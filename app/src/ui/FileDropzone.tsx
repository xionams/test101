import { useCallback, useRef, useState } from 'react';
import { useChatStore } from '../store/chatStore';

export function FileDropzone() {
  const loadZipFile = useChatStore((s) => s.loadZipFile);
  const status = useChatStore((s) => s.status);
  const errorMessage = useChatStore((s) => s.errorMessage);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      void loadZipFile(file);
    },
    [loadZipFile],
  );

  return (
    <div
      className={`dropzone ${isDragging ? 'dropzone--active' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFile(e.dataTransfer.files[0]);
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".zip"
        hidden
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <div className="dropzone-icon" aria-hidden="true">
        💬
      </div>
      <h1>WhatsApp Chat Viewer</h1>
      <p>Drop your exported chat ZIP here, or click to choose a file.</p>
      <p className="dropzone-hint">Everything runs locally in your browser — nothing is uploaded.</p>
      {status === 'loading' && <p className="dropzone-status">Parsing chat…</p>}
      {status === 'error' && <p className="dropzone-error">{errorMessage}</p>}
    </div>
  );
}
