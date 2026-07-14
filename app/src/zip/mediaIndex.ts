import { mimeTypeFromFileName } from '../parser/mediaExt';
import type { MediaResolver } from '../parser/classify';
import type { MediaRef } from '../parser/types';
import type { ZipEntryMeta } from './protocol';

function basename(path: string): string {
  const idx = path.lastIndexOf('/');
  return idx === -1 ? path : path.slice(idx + 1);
}

/**
 * Matches filenames as referenced in the chat text against actual zip entries.
 * WhatsApp exports are normally flat (no subfolders), but we match by basename as a
 * fallback in case an export tool nested media under a directory.
 */
export function buildMediaResolver(entries: ZipEntryMeta[]): MediaResolver {
  const byExactName = new Map<string, ZipEntryMeta>();
  const byLowerName = new Map<string, ZipEntryMeta>();
  const byBasename = new Map<string, ZipEntryMeta>();

  for (const entry of entries) {
    byExactName.set(entry.name, entry);
    byLowerName.set(entry.name.toLowerCase(), entry);
    const base = basename(entry.name).toLowerCase();
    if (!byBasename.has(base)) byBasename.set(base, entry);
  }

  return {
    resolve(fileName: string): MediaRef {
      const match =
        byExactName.get(fileName) ??
        byLowerName.get(fileName.toLowerCase()) ??
        byBasename.get(basename(fileName).toLowerCase());

      if (!match) return { status: 'missing' };
      return {
        status: 'resolved',
        zipEntryPath: match.name,
        mimeType: mimeTypeFromFileName(match.name),
        sizeBytes: match.size,
      };
    },
  };
}
