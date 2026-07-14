import { useChatStore } from '../store/chatStore';
import type { ParsedChat } from '../parser/types';

export function ChatHeader({ chat }: { chat: ParsedChat }) {
  const meParticipant = useChatStore((s) => s.meParticipant);
  const setMeParticipant = useChatStore((s) => s.setMeParticipant);
  const reset = useChatStore((s) => s.reset);
  const fileName = useChatStore((s) => s.fileName);

  const otherNames = chat.participants.filter((p) => p !== meParticipant);
  const title = otherNames.length > 0 ? otherNames.join(', ') : (chat.participants[0] ?? 'Chat');

  return (
    <header className="chat-header">
      <button className="chat-header-back" onClick={reset} aria-label="Load a different file" title="Load a different file">
        ←
      </button>
      <div className="chat-header-title">
        <div className="chat-header-name">{title}</div>
        <div className="chat-header-filename">{fileName}</div>
      </div>
      <label className="chat-header-me">
        You are:
        <select value={meParticipant ?? ''} onChange={(e) => setMeParticipant(e.target.value)}>
          {chat.participants.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>
    </header>
  );
}
