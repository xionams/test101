import { classifyMessage, type MediaResolver } from './classify';
import { tokenizeChat } from './tokenizer';
import type { ParsedChat } from './types';

export function parseChat(chatText: string, mediaResolver?: MediaResolver): ParsedChat {
  const rawMessages = tokenizeChat(chatText);
  const messages = rawMessages.map((raw, i) => classifyMessage(raw, `msg-${i}`, mediaResolver));

  const participants: string[] = [];
  const seen = new Set<string>();
  for (const msg of messages) {
    if (msg.sender && !seen.has(msg.sender)) {
      seen.add(msg.sender);
      participants.push(msg.sender);
    }
  }

  return { participants, messages };
}
