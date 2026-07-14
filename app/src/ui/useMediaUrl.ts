import { useEffect, useState } from 'react';
import { useChatStore } from '../store/chatStore';
import type { MediaRef } from '../parser/types';

interface MediaUrlState {
  url: string | null;
  loading: boolean;
  error: string | null;
}

/** Lazily fetches (and caches, via the store) the object URL for a resolved media entry. */
export function useMediaUrl(media: MediaRef): MediaUrlState {
  const getMediaUrl = useChatStore((s) => s.getMediaUrl);
  const [state, setState] = useState<MediaUrlState>({ url: null, loading: false, error: null });

  useEffect(() => {
    if (media.status !== 'resolved') {
      setState({ url: null, loading: false, error: null });
      return;
    }
    let cancelled = false;
    setState({ url: null, loading: true, error: null });
    getMediaUrl(media.zipEntryPath)
      .then((url) => {
        if (!cancelled) setState({ url, loading: false, error: null });
      })
      .catch((err) => {
        if (!cancelled) {
          setState({ url: null, loading: false, error: err instanceof Error ? err.message : String(err) });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [media.status === 'resolved' ? media.zipEntryPath : null, getMediaUrl]);

  return state;
}
