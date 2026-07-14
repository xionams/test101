export interface AttachmentMatch {
  fileName: string;
  caption?: string;
}

// iOS and modern Android: "<label: filename>" where the label is localized ("attached",
// "מצורף", etc), so we match the shape rather than any specific word. Optional caption
// text may precede the tag on the same logical message.
const TAG_ATTACHMENT_RE = /^([\s\S]*?)\s*<[^<>:]+:\s*([^<>]+?)>\s*$/;

// Older Android: the filename itself is followed by a localized "(file attached)"-style
// suffix. We only accept this when it's the entire message, since captions on this
// format live in separate messages rather than sharing the line.
const SUFFIX_ATTACHMENT_RE = /^([^\n]+?)\s*\([^()]*\)\s*$/;
const SUFFIX_ATTACHMENT_KEYWORD_RE = /attach|מצורף/i;

/** Detects an attachment reference in message content and separates it from any caption. */
export function extractAttachment(content: string): AttachmentMatch | null {
  const tagMatch = content.match(TAG_ATTACHMENT_RE);
  if (tagMatch) {
    const [, caption, fileName] = tagMatch;
    const trimmedCaption = caption.trim();
    return { fileName: fileName.trim(), caption: trimmedCaption || undefined };
  }

  const suffixMatch = content.match(SUFFIX_ATTACHMENT_RE);
  if (suffixMatch && SUFFIX_ATTACHMENT_KEYWORD_RE.test(content) && looksLikeFileName(suffixMatch[1])) {
    return { fileName: suffixMatch[1].trim() };
  }

  return null;
}

function looksLikeFileName(candidate: string): boolean {
  return /\.[a-zA-Z0-9]{2,5}$/.test(candidate.trim());
}

export { mediaKindFromFileName } from './mediaExt';
