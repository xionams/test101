import type { CallOutcome, SystemSubtype } from './types';

/**
 * WhatsApp renders system-style events (encryption notices, security code changes,
 * group events, call log lines) as plain sender-attributed message lines with no
 * structural marker distinguishing them from real chat messages. Detecting them is
 * therefore inherently locale-dependent pattern matching. This dictionary starts
 * with English (the most common export locale) plus Hebrew (verified against a real
 * export) and is intentionally structured so more locales can be added without
 * touching the classifier logic. Anything unmatched safely falls back to a normal
 * text message rather than being mis-rendered.
 */

export interface SystemPattern {
  subtype: SystemSubtype;
  test: (content: string) => boolean;
}

export const SYSTEM_PATTERNS: SystemPattern[] = [
  {
    subtype: 'encryption-notice',
    test: (c) => /end-to-end encrypted/i.test(c) || c.includes('מוצפנות מקצה לקצה'),
  },
  {
    subtype: 'security-code-change',
    test: (c) =>
      (/security code with/i.test(c) && /changed/i.test(c)) ||
      (c.includes('קוד האבטחה') && c.includes('שונה')),
  },
  {
    subtype: 'group-event',
    test: (c) =>
      /\b(created group|added|removed|left the group|changed the subject|changed this group|changed the group|became an admin|is now an admin)\b/i.test(
        c,
      ),
  },
];

export interface CallPattern {
  callKind: 'voice' | 'video';
  regex: RegExp;
}

// Matched at the start of the message content (after trimming): real call log lines
// always begin with the call phrase, so anchoring avoids false positives on ordinary
// text that merely mentions a call.
export const CALL_START_PATTERNS: CallPattern[] = [
  { callKind: 'video', regex: /^video call\b/i },
  { callKind: 'voice', regex: /^voice call\b/i },
  { callKind: 'video', regex: /^שיחת וידאו/ },
  { callKind: 'voice', regex: /^שיחה קולית/ },
];

interface OutcomeRule {
  outcome: CallOutcome;
  test: (content: string) => boolean;
}

const OUTCOME_RULES: OutcomeRule[] = [
  { outcome: 'missed', test: (c) => /missed/i.test(c) || c.includes('שלא נענתה') },
  {
    outcome: 'no-answer',
    // "no answer" and DND-silenced calls both mean the call never connected.
    test: (c) => /no answer/i.test(c) || c.includes('אין תשובה') || /\bsilenced\b/i.test(c) || c.includes('הושתקה'),
  },
];

// Duration text extraction is best-effort enrichment only: some locales spell small
// numbers as words (Hebrew "שתי דקות" = "two minutes", "דקה" = "a minute") rather than
// digits, which we don't attempt to fully parse. Call outcome does NOT depend on
// finding a duration match (see detectCallOutcome) - a call log line that isn't
// explicitly missed/no-answer is assumed to have connected.
const DURATION_RE =
  /(\d+\s?(?:h|hr|hrs|hours?|m|min|mins?|minutes?|s|sec|secs?|seconds?)\b|(?:\d+\s?)?(?:שעות?|דקות?|דקה|שניות?|שנייה))/i;

export function detectCallOutcome(content: string): { outcome: CallOutcome; durationText?: string } {
  for (const rule of OUTCOME_RULES) {
    if (rule.test(content)) return { outcome: rule.outcome };
  }
  const durationMatch = content.match(DURATION_RE);
  return { outcome: 'answered', durationText: durationMatch?.[1].trim() };
}

// "location: <google maps link>" - the label is again localized, so we key off the
// maps.google.com URL shape rather than the label text.
export const LOCATION_URL_RE = /https?:\/\/maps\.google\.com\/\?q=(-?\d+\.\d+),(-?\d+\.\d+)\S*/i;
