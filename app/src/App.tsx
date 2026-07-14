import './ui/chat.css';
import { ChatHeader } from './ui/ChatHeader';
import { ChatWindow } from './ui/ChatWindow';
import { FileDropzone } from './ui/FileDropzone';
import { useChatStore } from './store/chatStore';

function App() {
  const status = useChatStore((s) => s.status);
  const chat = useChatStore((s) => s.chat);
  const meParticipant = useChatStore((s) => s.meParticipant);

  if (status !== 'ready' || !chat) {
    return <FileDropzone />;
  }

  return (
    <div className="app-shell">
      <ChatHeader chat={chat} />
      <ChatWindow chat={chat} meParticipant={meParticipant} />
    </div>
  );
}

export default App;
