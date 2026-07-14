import { describe, expect, it } from 'vitest';
import { classifyMessage } from './classify';
import { tokenizeChat } from './tokenizer';
import type { MediaRef } from './types';
import {
  ANDROID_DASH_HEADER_WITH_MEDIA,
  ANDROID_DASH_SYSTEM_NO_SENDER,
  IOS_HEBREW_AUDIO_ATTACHMENT,
  IOS_HEBREW_DOC_WITH_CAPTION,
  IOS_HEBREW_ENCRYPTION_NOTICE,
  IOS_HEBREW_LOCATION,
  IOS_HEBREW_MISSED_VOICE_CALL,
  IOS_HEBREW_PLAIN_TEXT,
  IOS_HEBREW_SECURITY_CODE_CHANGE,
  IOS_HEBREW_STICKER,
  IOS_HEBREW_VIDEO_CALL_DURATION,
} from './fixtures/ios-hebrew-sample';

function classifyFirst(text: string, mediaResolver?: Parameters<typeof classifyMessage>[2]) {
  const [raw] = tokenizeChat(text);
  return classifyMessage(raw, 'id-0', mediaResolver);
}

const alwaysMissing = { resolve: (): MediaRef => ({ status: 'missing' }) };
const alwaysResolved = {
  resolve: (fileName: string): MediaRef => ({
    status: 'resolved',
    zipEntryPath: fileName,
    mimeType: 'application/octet-stream',
    sizeBytes: 123,
  }),
};

describe('classifyMessage', () => {
  it('classifies plain text messages', () => {
    const msg = classifyFirst(IOS_HEBREW_PLAIN_TEXT);
    expect(msg.type).toBe('text');
    if (msg.type === 'text') {
      expect(msg.text).toBe('מה שלומך היום?');
      expect(msg.links).toEqual([]);
    }
  });

  it('classifies an audio attachment and resolves media via the resolver', () => {
    const msg = classifyFirst(IOS_HEBREW_AUDIO_ATTACHMENT, alwaysResolved);
    expect(msg.type).toBe('media');
    if (msg.type === 'media') {
      expect(msg.mediaKind).toBe('audio');
      expect(msg.fileName).toBe('00000005-AUDIO-2020-07-23-18-24-23.opus');
      expect(msg.caption).toBeUndefined();
      expect(msg.media.status).toBe('resolved');
    }
  });

  it('flags missing media when the resolver cannot find the file', () => {
    const msg = classifyFirst(IOS_HEBREW_AUDIO_ATTACHMENT, alwaysMissing);
    expect(msg.type).toBe('media');
    if (msg.type === 'media') {
      expect(msg.media.status).toBe('missing');
    }
  });

  it('separates a caption from the attachment tag for documents', () => {
    const msg = classifyFirst(IOS_HEBREW_DOC_WITH_CAPTION, alwaysResolved);
    expect(msg.type).toBe('media');
    if (msg.type === 'media') {
      expect(msg.mediaKind).toBe('document');
      expect(msg.fileName).toBe('00000002-Note 1 Jan 2024 10_00_00.pdf');
      expect(msg.caption).toContain('Note 1 Jan 2024 10_00_00.pdf');
      expect(msg.caption).toContain('דפים');
    }
  });

  it('classifies webp stickers by filename hint', () => {
    const msg = classifyFirst(IOS_HEBREW_STICKER, alwaysResolved);
    expect(msg.type).toBe('media');
    if (msg.type === 'media') expect(msg.mediaKind).toBe('sticker');
  });

  it('classifies the Android media reference format', () => {
    const msg = classifyFirst(ANDROID_DASH_HEADER_WITH_MEDIA, alwaysResolved);
    expect(msg.type).toBe('media');
    if (msg.type === 'media') {
      expect(msg.mediaKind).toBe('image');
      expect(msg.fileName).toBe('IMG-20231231-WA0002.jpg');
    }
  });

  it('classifies the WhatsApp default encryption notice as a system message', () => {
    const msg = classifyFirst(IOS_HEBREW_ENCRYPTION_NOTICE);
    expect(msg.type).toBe('system');
    if (msg.type === 'system') expect(msg.subtype).toBe('encryption-notice');
  });

  it('classifies Android system messages with no sender', () => {
    const msg = classifyFirst(ANDROID_DASH_SYSTEM_NO_SENDER);
    expect(msg.type).toBe('system');
    if (msg.type === 'system') expect(msg.subtype).toBe('encryption-notice');
    expect(msg.sender).toBe('');
  });

  it('classifies a security code change notice', () => {
    const msg = classifyFirst(IOS_HEBREW_SECURITY_CODE_CHANGE);
    expect(msg.type).toBe('system');
    if (msg.type === 'system') expect(msg.subtype).toBe('security-code-change');
  });

  it('classifies a missed voice call', () => {
    const msg = classifyFirst(IOS_HEBREW_MISSED_VOICE_CALL);
    expect(msg.type).toBe('call');
    if (msg.type === 'call') {
      expect(msg.callKind).toBe('voice');
      expect(msg.outcome).toBe('missed');
    }
  });

  it('classifies an answered video call with duration', () => {
    const msg = classifyFirst(IOS_HEBREW_VIDEO_CALL_DURATION);
    expect(msg.type).toBe('call');
    if (msg.type === 'call') {
      expect(msg.callKind).toBe('video');
      expect(msg.outcome).toBe('answered');
      expect(msg.durationText).toContain('27');
    }
  });

  it('classifies a location share and extracts coordinates', () => {
    const msg = classifyFirst(IOS_HEBREW_LOCATION);
    expect(msg.type).toBe('location');
    if (msg.type === 'location') {
      expect(msg.lat).toBeCloseTo(40.689247);
      expect(msg.lon).toBeCloseTo(-74.044502);
    }
  });

  it('extracts links from plain text messages', () => {
    const [raw] = tokenizeChat('[1.1.2024, 10:00] A: check https://example.com/foo out');
    const msg = classifyMessage(raw, 'id-0');
    expect(msg.type).toBe('text');
    if (msg.type === 'text') expect(msg.links).toEqual(['https://example.com/foo']);
  });

  it('does not misclassify ordinary text mentioning "call" as a call message', () => {
    const [raw] = tokenizeChat('[1.1.2024, 10:00] A: that video call yesterday was fun');
    const msg = classifyMessage(raw, 'id-0');
    expect(msg.type).toBe('text');
  });
});
