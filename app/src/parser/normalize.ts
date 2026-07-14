/**
 * Unicode bidirectional control characters that WhatsApp (especially iOS) sprinkles
 * throughout exported text (around timestamps, before RTL content, etc). They carry
 * no semantic meaning for parsing or display in our UI, so we strip them everywhere
 * up front rather than trying to parse around them.
 *
 * Explicit escapes (rather than literal invisible characters in source) so the exact
 * code points are unambiguous:
 *   U+200E LEFT-TO-RIGHT MARK        U+200F RIGHT-TO-LEFT MARK
 *   U+202A..U+202E embedding/override/pop-directional-formatting controls
 *   U+2066..U+2069 isolate controls (LRI/RLI/FSI/PDI)
 */
const BIDI_CONTROL_CHARS_RE = /[‎‏‪-‮⁦-⁩]/g;

export function stripBidiControlChars(input: string): string {
  return input.replace(BIDI_CONTROL_CHARS_RE, '');
}

/** Normalizes CRLF/CR line endings to LF and strips bidi control characters. */
export function normalizeChatText(input: string): string {
  const unifiedNewlines = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return stripBidiControlChars(unifiedNewlines);
}
