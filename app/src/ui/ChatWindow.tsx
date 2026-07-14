import { useMemo } from 'react';
import { List, useDynamicRowHeight, type RowComponentProps } from 'react-window';
import { buildRows, type ChatRow } from './buildRows';
import { DateSeparator } from './DateSeparator';
import { MessageBubble } from './MessageBubble';
import type { ParsedChat } from '../parser/types';

interface RowProps {
  rows: ChatRow[];
  meParticipant: string | null;
  // WhatsApp only labels the sender on each bubble in group chats; in a 1:1 chat the
  // left/right side already says who sent it.
  isGroupChat: boolean;
}

function Row({ index, style, rows, meParticipant, isGroupChat }: RowComponentProps<RowProps>) {
  const row = rows[index];
  return (
    <div style={style}>
      {row.kind === 'date' ? (
        <DateSeparator date={row.date} />
      ) : (
        <MessageBubble
          message={row.message}
          isMine={row.message.sender !== '' && row.message.sender === meParticipant}
          showSender={isGroupChat && !row.groupedWithPrevious}
        />
      )}
    </div>
  );
}

export function ChatWindow({ chat, meParticipant }: { chat: ParsedChat; meParticipant: string | null }) {
  const rows = useMemo(() => buildRows(chat.messages), [chat.messages]);
  const rowHeight = useDynamicRowHeight({ defaultRowHeight: 64 });
  const isGroupChat = chat.participants.length > 2;

  return (
    <div className="chat-window">
      <List
        rowComponent={Row}
        rowCount={rows.length}
        rowHeight={rowHeight}
        rowProps={{ rows, meParticipant, isGroupChat }}
        overscanCount={8}
        className="chat-list"
      />
    </div>
  );
}
