// Synthetic Hebrew iOS-export fixtures. These reproduce the exact structural quirks
// found in a real iOS WhatsApp export (bidi control characters, attachment tag shape,
// multiline continuation, system/call/location message wording) but with fabricated
// names, GPS coordinates, and conversational content — no real personal data.

export const IOS_HEBREW_ENCRYPTION_NOTICE =
  "[1.7.2020, 18:42:02] אלכס: ‏ההודעות והשיחות מוצפנות מקצה לקצה, ורק האנשים בצ'אט הזה יכולים לקרוא אותן, להאזין להן ולשתף אותן.";

export const IOS_HEBREW_DOC_WITH_CAPTION =
  '‏[1.7.2020, 18:42:02] מאיה: Note 1 Jan 2024 10_00_00.pdf • ‏2 דפים ‏<מצורף: 00000002-Note 1 Jan 2024 10_00_00.pdf>';

export const IOS_HEBREW_PLAIN_TEXT = '[2.7.2020, 18:48:27] מאיה: מה שלומך היום?';

export const IOS_HEBREW_AUDIO_ATTACHMENT =
  '‏[23.7.2020, 18:24:23] אלכס: ‏<מצורף: 00000005-AUDIO-2020-07-23-18-24-23.opus>';

export const IOS_HEBREW_MISSED_VOICE_CALL = '[28.7.2020, 15:30:00] אלכס: ‏שיחה קולית שלא נענתה';

export const IOS_HEBREW_VIDEO_CALL_DURATION = '[8.11.2025, 21:31:10] אלכס: ‏שיחת וידאו, ‏27 שניות';

export const IOS_HEBREW_SECURITY_CODE_CHANGE = '[30.9.2020, 23:39:44] אלכס: ‏קוד האבטחה עם אלכס שונה.';

export const IOS_HEBREW_LOCATION =
  '[29.10.2025, 20:01:27] אלכס: ‏מיקום: https://maps.google.com/?q=40.689247,-74.044502';

export const IOS_HEBREW_STICKER =
  '‏[17.2.2024, 22:40:29] מאיה: ‏<מצורף: 00000347-STICKER-2024-02-17-22-40-29.webp>';

// Multiline: a message whose second line has no header at all and must be
// joined to the first (CRLF line ending, matching real iOS export line endings).
export const IOS_HEBREW_MULTILINE =
  '[8.11.2025, 21:39:03] מאיה: יש לי משהו לספר לך\r\nזה קצת ארוך אז תשב בנוחות ותקרא את זה כשיש לך זמן פנוי';

// Synthetic Android-style lines (dash separator, no seconds, no brackets) to cover
// the other major export format, which this sample ZIP did not contain.
export const ANDROID_DASH_PLAIN_TEXT = '12/31/23, 9:05 AM - Alex: Happy new year!';
export const ANDROID_DASH_HEADER_WITH_MEDIA =
  '31/12/2023, 09:06 - Alex: IMG-20231231-WA0002.jpg (file attached)';
export const ANDROID_DASH_SYSTEM_NO_SENDER =
  '31/12/2023, 09:00 - Messages and calls are end-to-end encrypted.';
