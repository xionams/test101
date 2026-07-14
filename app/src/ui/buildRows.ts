import { dayKey } from './dateFormat';
import type { Message } from '../parser/types';

export type ChatRow =
  | { kind: 'date'; key: string; date: Date | null }
  | { kind: 'message'; key: string; message: Message; groupedWithPrevious: boolean };

/**
 * Flattens messages into a single render list with date separators inserted
 * between calendar days, and marks consecutive same-sender messages so the UI can
 * collapse repeated sender labels (like the real WhatsApp UI does).
 */
export function buildRows(messages: Message[]): ChatRow[] {
  const rows: ChatRow[] = [];
  let lastDayKey: string | null = null;
  let lastSender: string | null = null;

  for (const message of messages) {
    const currentDayKey = message.timestamp ? dayKey(message.timestamp) : 'unknown';
    if (currentDayKey !== lastDayKey) {
      rows.push({ kind: 'date', key: `date-${message.id}`, date: message.timestamp });
      lastDayKey = currentDayKey;
      lastSender = null;
    }

    rows.push({
      kind: 'message',
      key: message.id,
      message,
      groupedWithPrevious: message.sender !== '' && message.sender === lastSender,
    });
    lastSender = message.sender;
  }

  return rows;
}
