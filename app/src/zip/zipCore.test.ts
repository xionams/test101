import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { listEntries, pickChatEntryName, readEntry } from './zipCore';

function makeZip(files: Record<string, string>): Uint8Array {
  const encoded: Record<string, Uint8Array> = {};
  for (const [name, content] of Object.entries(files)) {
    encoded[name] = new TextEncoder().encode(content);
  }
  return zipSync(encoded);
}

describe('zipCore', () => {
  it('lists every entry with correct uncompressed size, without needing to inflate them', () => {
    const bytes = makeZip({
      '_chat.txt': 'hello chat',
      'photo.jpg': 'x'.repeat(500),
    });
    const entries = listEntries(bytes);
    expect(entries).toEqual(
      expect.arrayContaining([
        { name: '_chat.txt', size: 10 },
        { name: 'photo.jpg', size: 500 },
      ]),
    );
  });

  it('inflates only the requested entry on demand', () => {
    const bytes = makeZip({ '_chat.txt': 'hello', 'a.opus': 'audio-bytes-here' });
    const data = readEntry(bytes, 'a.opus');
    expect(data).not.toBeNull();
    expect(new TextDecoder().decode(data!)).toBe('audio-bytes-here');
  });

  it('returns null for an entry that does not exist', () => {
    const bytes = makeZip({ '_chat.txt': 'hello' });
    expect(readEntry(bytes, 'missing.jpg')).toBeNull();
  });

  it('picks the iOS-style _chat.txt over other files', () => {
    const entries = [
      { name: 'readme.txt', size: 10 },
      { name: '_chat.txt', size: 5000 },
      { name: 'photo.jpg', size: 100 },
    ];
    expect(pickChatEntryName(entries)).toBe('_chat.txt');
  });

  it('picks a chat-named txt file when it is not literally _chat.txt', () => {
    const entries = [
      { name: 'readme.txt', size: 10 },
      { name: 'WhatsApp Chat with Alex.txt', size: 5000 },
    ];
    expect(pickChatEntryName(entries)).toBe('WhatsApp Chat with Alex.txt');
  });

  it('falls back to the largest txt file when nothing looks chat-specific', () => {
    const entries = [
      { name: 'small.txt', size: 10 },
      { name: 'big.txt', size: 5000 },
    ];
    expect(pickChatEntryName(entries)).toBe('big.txt');
  });

  it('returns null when no txt file is present', () => {
    expect(pickChatEntryName([{ name: 'photo.jpg', size: 10 }])).toBeNull();
  });
});
