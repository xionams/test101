import { extractAttachment, mediaKindFromFileName } from './attachment';
import {
  CALL_START_PATTERNS,
  detectCallOutcome,
  LOCATION_URL_RE,
  SYSTEM_PATTERNS,
} from './systemDictionary';
import type { Message, MediaRef, RawLogicalMessage } from './types';

const URL_RE = /https?:\/\/\S+/g;

export interface MediaResolver {
  /** Resolves a referenced filename (as it appears in the chat text) to a zip entry, if any. */
  resolve(fileName: string): MediaRef;
}

const UNRESOLVED_MEDIA_RESOLVER: MediaResolver = {
  resolve: () => ({ status: 'missing' }),
};

export function classifyMessage(
  raw: RawLogicalMessage,
  id: string,
  mediaResolver: MediaResolver = UNRESOLVED_MEDIA_RESOLVER,
): Message {
  const base = {
    id,
    timestamp: raw.timestamp,
    rawDate: raw.rawDate,
    sender: raw.sender,
    raw: raw.raw,
  };

  const content = raw.content.trim();

  const attachment = extractAttachment(content);
  if (attachment) {
    return {
      ...base,
      type: 'media',
      mediaKind: mediaKindFromFileName(attachment.fileName),
      fileName: attachment.fileName,
      caption: attachment.caption,
      media: mediaResolver.resolve(attachment.fileName),
    };
  }

  const locationMatch = content.match(LOCATION_URL_RE);
  if (locationMatch) {
    return {
      ...base,
      type: 'location',
      mapUrl: locationMatch[0],
      lat: Number(locationMatch[1]),
      lon: Number(locationMatch[2]),
    };
  }

  const callPattern = CALL_START_PATTERNS.find((p) => p.regex.test(content));
  if (callPattern) {
    const { outcome, durationText } = detectCallOutcome(content);
    return {
      ...base,
      type: 'call',
      callKind: callPattern.callKind,
      outcome,
      durationText,
      text: content,
    };
  }

  const systemPattern = SYSTEM_PATTERNS.find((p) => p.test(content));
  if (systemPattern) {
    return {
      ...base,
      type: 'system',
      subtype: systemPattern.subtype,
      text: content,
    };
  }

  return {
    ...base,
    type: 'text',
    text: content,
    links: content.match(URL_RE) ?? [],
  };
}
