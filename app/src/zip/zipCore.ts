import { unzipSync } from 'fflate';
import type { ZipEntryMeta } from './protocol';

const CHAT_FILE_CANDIDATE_RE = /(^|\/)_chat\.txt$/i;

/**
 * Picks the chat transcript entry out of a ZIP's file list. iOS exports always name
 * it exactly "_chat.txt"; other export tools may use a different name (e.g. "WhatsApp
 * Chat with X.txt" on Android), so we fall back to heuristics rather than requiring
 * the exact iOS name.
 */
export function pickChatEntryName(entries: ZipEntryMeta[]): string | null {
  const txtEntries = entries.filter((e) => /\.txt$/i.test(e.name));
  if (txtEntries.length === 0) return null;

  const exact = txtEntries.find((e) => CHAT_FILE_CANDIDATE_RE.test(e.name));
  if (exact) return exact.name;

  if (txtEntries.length === 1) return txtEntries[0].name;

  const withChatInName = txtEntries.filter((e) => /chat/i.test(e.name));
  if (withChatInName.length > 0) {
    return withChatInName.reduce((a, b) => (b.size > a.size ? b : a)).name;
  }

  return txtEntries.reduce((a, b) => (b.size > a.size ? b : a)).name;
}

/**
 * Lists every entry in the zip with its uncompressed size, without inflating any
 * file contents - a filter that always returns false still walks the central
 * directory (fflate invokes the filter with each entry's metadata before deciding
 * whether to inflate), so this is cheap even for archives with large media files.
 */
export function listEntries(bytes: Uint8Array): ZipEntryMeta[] {
  const entries: ZipEntryMeta[] = [];
  unzipSync(bytes, {
    filter: (file) => {
      entries.push({ name: file.name, size: file.originalSize });
      return false;
    },
  });
  return entries;
}

export function readEntry(bytes: Uint8Array, entryName: string): Uint8Array | null {
  const extracted = unzipSync(bytes, { filter: (file) => file.name === entryName });
  return extracted[entryName] ?? null;
}
