// Core data model for a parsed WhatsApp export.

export type MessageType = 'text' | 'media' | 'system' | 'call' | 'location';

export interface BaseMessage {
  id: string;
  /** Parsed timestamp. May be null if the date/time could not be parsed. */
  timestamp: Date | null;
  /** Original date/time string as it appeared in the export, kept for debugging and display fallback. */
  rawDate: string;
  sender: string;
  type: MessageType;
  /** Original raw text block (all joined lines) this message was parsed from. */
  raw: string;
}

export interface TextMessage extends BaseMessage {
  type: 'text';
  text: string;
  links: string[];
}

export type MediaKind = 'image' | 'video' | 'audio' | 'document' | 'sticker' | 'other';

export interface MediaRefResolved {
  status: 'resolved';
  zipEntryPath: string;
  mimeType: string;
  sizeBytes: number;
}

export interface MediaRefMissing {
  status: 'missing';
}

export type MediaRef = MediaRefResolved | MediaRefMissing;

export interface MediaMessage extends BaseMessage {
  type: 'media';
  mediaKind: MediaKind;
  fileName: string;
  caption?: string;
  media: MediaRef;
}

export type SystemSubtype =
  | 'encryption-notice'
  | 'security-code-change'
  | 'group-event'
  | 'other';

export interface SystemMessage extends BaseMessage {
  type: 'system';
  subtype: SystemSubtype;
  text: string;
}

export type CallOutcome = 'answered' | 'missed' | 'no-answer' | 'unknown';

export interface CallMessage extends BaseMessage {
  type: 'call';
  callKind: 'voice' | 'video';
  outcome: CallOutcome;
  durationText?: string;
  /** Original (localized) message text, used as the display fallback since outcome
   *  labels are only detected for the locales in the system dictionary. */
  text: string;
}

export interface LocationMessage extends BaseMessage {
  type: 'location';
  mapUrl: string;
  lat?: number;
  lon?: number;
}

export type Message =
  | TextMessage
  | MediaMessage
  | SystemMessage
  | CallMessage
  | LocationMessage;

export interface ParsedChat {
  participants: string[];
  messages: Message[];
}

/** A logical message line before classification: header fields + joined raw content. */
export interface RawLogicalMessage {
  rawDate: string;
  timestamp: Date | null;
  sender: string;
  content: string;
  raw: string;
}
