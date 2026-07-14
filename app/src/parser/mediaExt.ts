import type { MediaKind } from './types';

interface ExtInfo {
  kind: MediaKind;
  mime: string;
}

const EXT_INFO: Record<string, ExtInfo> = {
  jpg: { kind: 'image', mime: 'image/jpeg' },
  jpeg: { kind: 'image', mime: 'image/jpeg' },
  png: { kind: 'image', mime: 'image/png' },
  gif: { kind: 'image', mime: 'image/gif' },
  bmp: { kind: 'image', mime: 'image/bmp' },
  heic: { kind: 'image', mime: 'image/heic' },
  heif: { kind: 'image', mime: 'image/heif' },

  mp4: { kind: 'video', mime: 'video/mp4' },
  mov: { kind: 'video', mime: 'video/quicktime' },
  avi: { kind: 'video', mime: 'video/x-msvideo' },
  mkv: { kind: 'video', mime: 'video/x-matroska' },
  '3gp': { kind: 'video', mime: 'video/3gpp' },
  webm: { kind: 'video', mime: 'video/webm' },

  opus: { kind: 'audio', mime: 'audio/ogg; codecs=opus' },
  mp3: { kind: 'audio', mime: 'audio/mpeg' },
  m4a: { kind: 'audio', mime: 'audio/mp4' },
  aac: { kind: 'audio', mime: 'audio/aac' },
  wav: { kind: 'audio', mime: 'audio/wav' },
  ogg: { kind: 'audio', mime: 'audio/ogg' },
  amr: { kind: 'audio', mime: 'audio/amr' },

  pdf: { kind: 'document', mime: 'application/pdf' },
  doc: { kind: 'document', mime: 'application/msword' },
  docx: {
    kind: 'document',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
  xls: { kind: 'document', mime: 'application/vnd.ms-excel' },
  xlsx: {
    kind: 'document',
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  },
  ppt: { kind: 'document', mime: 'application/vnd.ms-powerpoint' },
  pptx: {
    kind: 'document',
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  },
  txt: { kind: 'document', mime: 'text/plain' },
  csv: { kind: 'document', mime: 'text/csv' },
  zip: { kind: 'document', mime: 'application/zip' },
  rar: { kind: 'document', mime: 'application/vnd.rar' },
  epub: { kind: 'document', mime: 'application/epub+zip' },

  webp: { kind: 'sticker', mime: 'image/webp' },
};

function getExtension(fileName: string): string {
  const match = fileName.match(/\.([a-zA-Z0-9]+)$/);
  return match ? match[1].toLowerCase() : '';
}

export function mediaKindFromFileName(fileName: string): MediaKind {
  if (/sticker/i.test(fileName)) return 'sticker';
  return EXT_INFO[getExtension(fileName)]?.kind ?? 'other';
}

export function mimeTypeFromFileName(fileName: string): string {
  return EXT_INFO[getExtension(fileName)]?.mime ?? 'application/octet-stream';
}
