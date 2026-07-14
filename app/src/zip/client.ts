import { buildMediaResolver } from './mediaIndex';
import type {
  GetMediaRequest,
  LoadRequest,
  WorkerRequest,
  WorkerResponse,
  ZipEntryMeta,
} from './protocol';
import type { MediaResolver } from '../parser/classify';

export interface LoadedZip {
  chatText: string;
  chatEntryName: string;
  entries: ZipEntryMeta[];
  mediaResolver: MediaResolver;
}

type PendingResolver = (response: WorkerResponse) => void;

/**
 * Owns a single dedicated Web Worker for one loaded ZIP session, so unzip and media
 * decompression never block the UI thread. The original File/ArrayBuffer is only
 * ever read, never written back to - the source ZIP is left untouched.
 */
export class ZipSession {
  private worker: Worker;
  private nextRequestId = 1;
  private pending = new Map<number, PendingResolver>();

  constructor() {
    this.worker = new Worker(new URL('../workers/zipWorker.ts', import.meta.url), {
      type: 'module',
    });
    this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const resolver = this.pending.get(event.data.requestId);
      if (resolver) {
        this.pending.delete(event.data.requestId);
        resolver(event.data);
      }
    };
  }

  private send(request: WorkerRequest, transfer: Transferable[] = []): Promise<WorkerResponse> {
    return new Promise((resolve) => {
      this.pending.set(request.requestId, resolve);
      this.worker.postMessage(request, transfer);
    });
  }

  async load(file: File): Promise<LoadedZip> {
    const buffer = await file.arrayBuffer();
    const request: LoadRequest = { type: 'load', requestId: this.nextRequestId++, buffer };
    const response = await this.send(request, [buffer]);
    if (response.type !== 'load-result') throw new Error('Unexpected worker response');
    if (!response.ok) throw new Error(response.error);

    return {
      chatText: response.chatText,
      chatEntryName: response.chatEntryName,
      entries: response.entries,
      mediaResolver: buildMediaResolver(response.entries),
    };
  }

  async getMediaBytes(entryName: string): Promise<ArrayBuffer> {
    const request: GetMediaRequest = {
      type: 'get-media',
      requestId: this.nextRequestId++,
      entryName,
    };
    const response = await this.send(request);
    if (response.type !== 'get-media-result') throw new Error('Unexpected worker response');
    if (!response.ok) throw new Error(response.error);
    return response.bytes;
  }

  dispose(): void {
    this.worker.terminate();
    this.pending.clear();
  }
}
