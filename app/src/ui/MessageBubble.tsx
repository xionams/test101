import type { ReactNode } from 'react';
import { formatTime } from './dateFormat';
import { MediaContent } from './MediaContent';
import type { Message } from '../parser/types';

function linkify(text: string): ReactNode[] {
  const parts = text.split(/(https?:\/\/\S+)/g);
  return parts.map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noreferrer">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

function Timestamp({ message }: { message: Message }) {
  return <span className="msg-timestamp">{message.timestamp ? formatTime(message.timestamp) : message.rawDate}</span>;
}

function CallIcon({ callKind }: { callKind: 'voice' | 'video' }) {
  return <span aria-hidden="true">{callKind === 'video' ? '📹' : '📞'}</span>;
}

function BubbleContent({ message }: { message: Message }) {
  switch (message.type) {
    case 'text':
      return (
        <p className="msg-text" dir="auto">
          {linkify(message.text)}
        </p>
      );
    case 'media':
      return (
        <div className="msg-media">
          <MediaContent message={message} />
          {message.caption && (
            <p className="msg-text msg-caption" dir="auto">
              {linkify(message.caption)}
            </p>
          )}
        </div>
      );
    case 'location':
      return (
        <a className="msg-location" href={message.mapUrl} target="_blank" rel="noreferrer">
          <span aria-hidden="true">📍</span>
          <span>View shared location</span>
        </a>
      );
    case 'call':
      return (
        <p className="msg-call" dir="auto">
          <CallIcon callKind={message.callKind} /> {message.text}
        </p>
      );
    case 'system':
      return null; // rendered by SystemBanner instead
  }
}

export function SystemBanner({ message }: { message: Extract<Message, { type: 'system' }> }) {
  return (
    <div className="system-banner">
      <span dir="auto">{message.text}</span>
    </div>
  );
}

export function MessageBubble({
  message,
  isMine,
  showSender,
}: {
  message: Message;
  isMine: boolean;
  showSender: boolean;
}) {
  if (message.type === 'system') {
    return <SystemBanner message={message} />;
  }

  return (
    <div className={`msg-row ${isMine ? 'msg-row--mine' : 'msg-row--theirs'}`}>
      <div className={`msg-bubble msg-bubble--${message.type} ${isMine ? 'msg-bubble--mine' : 'msg-bubble--theirs'}`}>
        {showSender && !isMine && <div className="msg-sender">{message.sender}</div>}
        <BubbleContent message={message} />
        <Timestamp message={message} />
      </div>
    </div>
  );
}
