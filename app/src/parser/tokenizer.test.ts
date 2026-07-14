import { describe, expect, it } from 'vitest';
import { tokenizeChat } from './tokenizer';
import {
  ANDROID_DASH_HEADER_WITH_MEDIA,
  ANDROID_DASH_PLAIN_TEXT,
  ANDROID_DASH_SYSTEM_NO_SENDER,
  IOS_HEBREW_AUDIO_ATTACHMENT,
  IOS_HEBREW_DOC_WITH_CAPTION,
  IOS_HEBREW_ENCRYPTION_NOTICE,
  IOS_HEBREW_MULTILINE,
  IOS_HEBREW_PLAIN_TEXT,
} from './fixtures/ios-hebrew-sample';

describe('tokenizeChat', () => {
  it('parses a simple iOS-bracket plain text message', () => {
    const [msg] = tokenizeChat(IOS_HEBREW_PLAIN_TEXT);
    expect(msg.sender).toBe('מאיה');
    expect(msg.content).toBe('מה שלומך היום?');
    expect(msg.timestamp).not.toBeNull();
    expect(msg.timestamp!.getFullYear()).toBe(2020);
    expect(msg.timestamp!.getMonth()).toBe(6); // July = index 6
    expect(msg.timestamp!.getDate()).toBe(2);
    expect(msg.timestamp!.getHours()).toBe(18);
    expect(msg.timestamp!.getMinutes()).toBe(48);
  });

  it('strips bidi control chars while keeping message content', () => {
    const [msg] = tokenizeChat(IOS_HEBREW_ENCRYPTION_NOTICE);
    expect(msg.content).not.toMatch(/[‎‏]/);
    expect(msg.content).toContain('מוצפנות מקצה לקצה');
  });

  it('keeps the attachment tag and caption together for docs with a caption', () => {
    const [msg] = tokenizeChat(IOS_HEBREW_DOC_WITH_CAPTION);
    expect(msg.sender).toBe('מאיה');
    expect(msg.content).toContain('<מצורף: 00000002-Note 1 Jan 2024 10_00_00.pdf>');
    expect(msg.content).toContain('Note 1 Jan 2024 10_00_00.pdf');
  });

  it('parses a plain attachment-only message', () => {
    const [msg] = tokenizeChat(IOS_HEBREW_AUDIO_ATTACHMENT);
    expect(msg.sender).toBe('אלכס');
    expect(msg.content).toBe('<מצורף: 00000005-AUDIO-2020-07-23-18-24-23.opus>');
  });

  it('joins a continuation line with no header into the previous message', () => {
    const [msg] = tokenizeChat(IOS_HEBREW_MULTILINE);
    expect(msg.content.split('\n')).toHaveLength(2);
    expect(msg.content).toContain('יש לי משהו לספר לך');
    expect(msg.content).toContain('זה קצת ארוך');
  });

  it('produces one message per header line across multiple messages', () => {
    const text = [IOS_HEBREW_PLAIN_TEXT, IOS_HEBREW_AUDIO_ATTACHMENT].join('\n');
    const messages = tokenizeChat(text);
    expect(messages).toHaveLength(2);
  });

  it('parses Android dash-style headers with AM/PM and 2-digit year', () => {
    const [msg] = tokenizeChat(ANDROID_DASH_PLAIN_TEXT);
    expect(msg.sender).toBe('Alex');
    expect(msg.content).toBe('Happy new year!');
    expect(msg.timestamp!.getFullYear()).toBe(2023);
    expect(msg.timestamp!.getMonth()).toBe(11); // December
    expect(msg.timestamp!.getDate()).toBe(31);
    expect(msg.timestamp!.getHours()).toBe(9);
  });

  it('parses Android dash-style media reference lines', () => {
    const [msg] = tokenizeChat(ANDROID_DASH_HEADER_WITH_MEDIA);
    expect(msg.sender).toBe('Alex');
    expect(msg.content).toBe('IMG-20231231-WA0002.jpg (file attached)');
  });

  it('handles Android system messages with no sender prefix', () => {
    const [msg] = tokenizeChat(ANDROID_DASH_SYSTEM_NO_SENDER);
    expect(msg.sender).toBe('');
    expect(msg.content).toBe('Messages and calls are end-to-end encrypted.');
  });

  it('infers day-first date order from unambiguous evidence in the file', () => {
    // 23.7.2020 -> day=23 is unambiguous (>12), pins DMY for the whole file.
    const text = '[1.2.2020, 09:00] A: first\n[23.7.2020, 10:00] A: second';
    const [first, second] = tokenizeChat(text);
    expect(first.timestamp!.getMonth()).toBe(1); // February
    expect(first.timestamp!.getDate()).toBe(1);
    expect(second.timestamp!.getMonth()).toBe(6); // July
    expect(second.timestamp!.getDate()).toBe(23);
  });

  it('infers month-first date order from unambiguous evidence in the file', () => {
    // 7/23/2020 -> second field=23 is unambiguous (>12), pins MDY for the whole file.
    const text = '[1/2/2020, 09:00] A: first\n[7/23/2020, 10:00] A: second';
    const [first, second] = tokenizeChat(text);
    expect(first.timestamp!.getMonth()).toBe(0); // January
    expect(first.timestamp!.getDate()).toBe(2);
    expect(second.timestamp!.getMonth()).toBe(6); // July
    expect(second.timestamp!.getDate()).toBe(23);
  });

  it('returns an empty array for empty input', () => {
    expect(tokenizeChat('')).toEqual([]);
  });
});
