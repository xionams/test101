/// <reference lib="webworker" />
import { listEntries, pickChatEntryName, readEntry } from '../zip/zipCore';
import type {
  GetMediaRequest,
  GetMediaResponse,
  GetMediaErrorResponse,
  LoadRequest,
  LoadResponse,
  LoadErrorResponse,
  WorkerResponse,
} from '../zip/protocol';

// The whole zip stays in memory here (as a single ArrayBuffer transferred once from
// the main thread) so individual media entries can be inflated on demand, without
// re-reading the source file. Only the requested entry is ever inflated at a time -
// this keeps memory bounded even for exports with hundreds of large video/audio files.
let zipBytes: Uint8Array | null = null;

function handleLoad(req: LoadRequest): LoadResponse | LoadErrorResponse {
  try {
    const bytes = new Uint8Array(req.buffer);
    zipBytes = bytes;
    const entries = listEntries(bytes).filter((e) => !e.name.endsWith('/'));

    const chatEntryName = pickChatEntryName(entries);
    if (!chatEntryName) {
      return {
        type: 'load-result',
        requestId: req.requestId,
        ok: false,
        error: 'No chat text file (e.g. _chat.txt) was found in this ZIP.',
      };
    }

    const chatBytes = readEntry(bytes, chatEntryName);
    if (!chatBytes) {
      return {
        type: 'load-result',
        requestId: req.requestId,
        ok: false,
        error: `Could not read ${chatEntryName} from the ZIP.`,
      };
    }
    const chatText = new TextDecoder('utf-8').decode(chatBytes);

    return {
      type: 'load-result',
      requestId: req.requestId,
      ok: true,
      chatText,
      chatEntryName,
      entries: entries.filter((e) => e.name !== chatEntryName),
    };
  } catch (err) {
    return {
      type: 'load-result',
      requestId: req.requestId,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function handleGetMedia(req: GetMediaRequest): GetMediaResponse | GetMediaErrorResponse {
  if (!zipBytes) {
    return {
      type: 'get-media-result',
      requestId: req.requestId,
      ok: false,
      entryName: req.entryName,
      error: 'Zip not loaded',
    };
  }
  try {
    const bytes = readEntry(zipBytes, req.entryName);
    if (!bytes) {
      return {
        type: 'get-media-result',
        requestId: req.requestId,
        ok: false,
        entryName: req.entryName,
        error: 'Entry not found in zip',
      };
    }
    // Copy into a freshly-allocated buffer sized exactly to the data so it can be
    // transferred (zero-copy) back to the main thread.
    const out = bytes.slice().buffer;
    return {
      type: 'get-media-result',
      requestId: req.requestId,
      ok: true,
      entryName: req.entryName,
      bytes: out,
    };
  } catch (err) {
    return {
      type: 'get-media-result',
      requestId: req.requestId,
      ok: false,
      entryName: req.entryName,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

self.onmessage = (event: MessageEvent<LoadRequest | GetMediaRequest>) => {
  const req = event.data;
  let response: WorkerResponse;
  let transfer: Transferable[] = [];

  if (req.type === 'load') {
    response = handleLoad(req);
  } else {
    response = handleGetMedia(req);
    if (response.ok) transfer = [response.bytes];
  }

  (self as unknown as Worker).postMessage(response, transfer);
};
