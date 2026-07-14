/**
 * WhatsApp exports render dates with locale-dependent field order (day-first almost
 * everywhere, month-first on US devices) and no reliable in-band marker for which is
 * which. We infer the order once per file: if any date in the file has a first or
 * second numeric field > 12, that field must be the day, which pins the order for
 * the whole file (WhatsApp is consistent within a single export). If the file never
 * disambiguates (all fields <= 12), we default to day-first, the more common
 * convention worldwide.
 */
export type DateFieldOrder = 'DMY' | 'MDY' | 'YMD';

export interface DateTimeParts {
  /** Raw numeric fields from the date string, in the order they appeared. */
  fields: [number, number, number];
  hour: number;
  minute: number;
  second: number;
  meridiem: 'AM' | 'PM' | null;
}

const DATE_TIME_RE =
  /^(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s?([APap][Mm]))?$/;

/** Parses "D.M.YYYY, H:MM:SS" (or slash/dash, 2-digit year, AM/PM, no seconds) into raw parts. */
export function parseDateTimeParts(dateStr: string, timeStr: string): DateTimeParts | null {
  const combined = `${dateStr}, ${timeStr}`;
  const m = combined.match(DATE_TIME_RE);
  if (!m) return null;
  const [, f1, f2, f3, h, mi, s, mer] = m;
  return {
    fields: [Number(f1), Number(f2), Number(f3)],
    hour: Number(h),
    minute: Number(mi),
    second: s ? Number(s) : 0,
    meridiem: mer ? ((mer.toUpperCase() as 'AM' | 'PM')) : null,
  };
}

/** Inspects all parsed date fields in a file and infers a consistent field order. */
export function inferDateFieldOrder(allParts: DateTimeParts[]): DateFieldOrder {
  for (const { fields } of allParts) {
    const [f1, f2, f3] = fields;
    if (f1 > 31 || f3 < 100) {
      // First field too large to be day/month, or third field looks like a 2-digit
      // fragment in the year slot only when swapped -- fall through to more checks.
    }
    if (f1 > 1000) return 'YMD';
    if (f1 > 12 && f1 <= 31) return 'DMY';
    if (f2 > 12 && f2 <= 31) return 'MDY';
  }
  return 'DMY';
}

function resolveYear(rawYear: number): number {
  if (rawYear >= 100) return rawYear;
  // 2-digit year: WhatsApp exports only ever cover the smartphone era.
  return rawYear + 2000;
}

export function buildDate(parts: DateTimeParts, order: DateFieldOrder): Date | null {
  const [f1, f2, f3] = parts.fields;
  let day: number, month: number, year: number;
  if (order === 'YMD') {
    year = resolveYear(f1);
    month = f2;
    day = f3;
  } else if (order === 'MDY') {
    month = f1;
    day = f2;
    year = resolveYear(f3);
  } else {
    day = f1;
    month = f2;
    year = resolveYear(f3);
  }

  let hour = parts.hour;
  if (parts.meridiem === 'PM' && hour < 12) hour += 12;
  if (parts.meridiem === 'AM' && hour === 12) hour = 0;

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(year, month - 1, day, hour, parts.minute, parts.second);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}
