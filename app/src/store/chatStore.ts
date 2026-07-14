import { create } from 'zustand';
import { parseChat } from '../parser/parseChat';
import type { ParsedChat } from '../parser/types';
import { ZipSession } from '../zip/client';

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

const MAX_CACHED_MEDIA_URLS = 200;

interface ChatState {
  status: LoadStatus;
  errorMessage: string | null;
  fileName: string | null;
  chat: ParsedChat | null;
  meParticipant: string | null;
  mediaUrlCache: Map<string, string>;
  mediaUrlOrder: string[];
  mediaErrors: Map<string, string>;

  loadZipFile: (file: File) => Promise<void>;
  setMeParticipant: (name: string) => void;
  reset: () => void;
  getMediaUrl: (zipEntryPath: string) => Promise<string>;
}

let zipSession: ZipSession | null = null;

function disposeZipSession() {
  zipSession?.dispose();
  zipSession = null;
}

export const useChatStore = create<ChatState>((set, get) => ({
  status: 'idle',
  errorMessage: null,
  fileName: null,
  chat: null,
  meParticipant: null,
  mediaUrlCache: new Map(),
  mediaUrlOrder: [],
  mediaErrors: new Map(),

  loadZipFile: async (file: File) => {
    disposeZipSession();
    get().mediaUrlCache.forEach((url) => URL.revokeObjectURL(url));
    set({
      status: 'loading',
      errorMessage: null,
      fileName: file.name,
      chat: null,
      meParticipant: null,
      mediaUrlCache: new Map(),
      mediaUrlOrder: [],
      mediaErrors: new Map(),
    });

    try {
      zipSession = new ZipSession();
      const loaded = await zipSession.load(file);
      const chat = parseChat(loaded.chatText, loaded.mediaResolver);
      set({
        status: 'ready',
        chat,
        meParticipant: chat.participants[0] ?? null,
      });
    } catch (err) {
      set({
        status: 'error',
        errorMessage: err instanceof Error ? err.message : String(err),
      });
    }
  },

  setMeParticipant: (name: string) => set({ meParticipant: name }),

  reset: () => {
    disposeZipSession();
    get().mediaUrlCache.forEach((url) => URL.revokeObjectURL(url));
    set({
      status: 'idle',
      errorMessage: null,
      fileName: null,
      chat: null,
      meParticipant: null,
      mediaUrlCache: new Map(),
      mediaUrlOrder: [],
      mediaErrors: new Map(),
    });
  },

  getMediaUrl: async (zipEntryPath: string) => {
    const cached = get().mediaUrlCache.get(zipEntryPath);
    if (cached) return cached;
    if (!zipSession) throw new Error('No zip loaded');

    const bytes = await zipSession.getMediaBytes(zipEntryPath);
    const url = URL.createObjectURL(new Blob([bytes]));

    set((state) => {
      const cache = new Map(state.mediaUrlCache);
      const order = [...state.mediaUrlOrder, zipEntryPath];
      cache.set(zipEntryPath, url);

      while (order.length > MAX_CACHED_MEDIA_URLS) {
        const evicted = order.shift();
        if (evicted) {
          const evictedUrl = cache.get(evicted);
          if (evictedUrl) URL.revokeObjectURL(evictedUrl);
          cache.delete(evicted);
        }
      }

      return { mediaUrlCache: cache, mediaUrlOrder: order };
    });

    return url;
  },
}));
