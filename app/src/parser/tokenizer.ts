import { normalizeChatText } from './normalize';
import {
  buildDate,
  inferDateFieldOrder,
  parseDateTimeParts,
  type DateTimeParts,
} from './dateParser';
import type { RawLogicalMessage } from './types';

const DATE_SRC = String.raw`\d{1,4}[./-]\d{1,2}[./-]\d{1,4}`;
const TIME_SRC = String.raw`\d{1,2}:\d{2}(?::\d{2})?(?:\s?[APap][Mm])?`;

// iOS-style: "[D.M.YYYY, H:MM:SS] Sender: content"
const BRACKET_HEADER_RE = new RegExp(`^\\[(${DATE_SRC}),\\s?(${TIME_SRC})\\]\\s?(.*)$`);
// Android-style: "D/M/YYYY, H:MM - Sender: content"
const DASH_HEADER_RE = new RegExp(`^(${DATE_SRC}),\\s?(${TIME_SRC})\\s-\\s(.*)$`);

// Sender/content split: WhatsApp sender names never contain ": ", so the first
// occurrence reliably separates sender from message body. System messages (group
// events, encryption notices on Android) have no sender prefix at all.
const SENDER_CONTENT_RE = /^([^:\n]+?): ([\s\S]*)$/;

interface HeaderMatch {
  dateStr: string;
  timeStr: string;
  rest: string;
}

function matchHeader(line: string): HeaderMatch | null {
  const bracket = line.match(BRACKET_HEADER_RE);
  if (bracket) {
    return { dateStr: bracket[1], timeStr: bracket[2], rest: bracket[3] };
  }
  const dash = line.match(DASH_HEADER_RE);
  if (dash) {
    return { dateStr: dash[1], timeStr: dash[2], rest: dash[3] };
  }
  return null;
}

interface PendingMessage {
  dateStr: string;
  timeStr: string;
  dateTimeParts: DateTimeParts | null;
  sender: string;
  contentLines: string[];
  rawLines: string[];
}

/**
 * Splits normalized chat text into logical messages, joining continuation lines
 * (multiline messages have no header of their own) into the preceding message.
 * Date/time strings are parsed to raw numeric parts in this pass; the actual
 * day/month field order is inferred afterwards from the whole file and applied
 * in a second pass (see `resolveTimestamps`).
 */
function tokenizeLines(lines: string[]): PendingMessage[] {
  const messages: PendingMessage[] = [];
  let current: PendingMessage | null = null;

  for (const line of lines) {
    const header = matchHeader(line);
    if (header) {
      if (current) messages.push(current);
      const senderMatch = header.rest.match(SENDER_CONTENT_RE);
      const sender = senderMatch ? senderMatch[1] : '';
      const content = senderMatch ? senderMatch[2] : header.rest;
      current = {
        dateStr: header.dateStr,
        timeStr: header.timeStr,
        dateTimeParts: parseDateTimeParts(header.dateStr, header.timeStr),
        sender,
        contentLines: [content],
        rawLines: [line],
      };
    } else if (current) {
      current.contentLines.push(line);
      current.rawLines.push(line);
    }
    // Lines before any header (e.g. stray blank leading lines) are dropped.
  }
  if (current) messages.push(current);
  return messages;
}

function resolveTimestamps(pending: PendingMessage[]): RawLogicalMessage[] {
  const allParts = pending
    .map((p) => p.dateTimeParts)
    .filter((p): p is DateTimeParts => p !== null);
  const order = inferDateFieldOrder(allParts);

  return pending.map((p) => ({
    rawDate: `${p.dateStr}, ${p.timeStr}`,
    timestamp: p.dateTimeParts ? buildDate(p.dateTimeParts, order) : null,
    sender: p.sender,
    content: p.contentLines.join('\n').trimEnd(),
    raw: p.rawLines.join('\n'),
  }));
}

export function tokenizeChat(text: string): RawLogicalMessage[] {
  const normalized = normalizeChatText(text);
  const lines = normalized.split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  const pending = tokenizeLines(lines);
  return resolveTimestamps(pending);
}
