// Message protocol between the main thread and the zip worker. Kept in a separate
// module (no runtime code) so both sides can share the exact same types.

export interface ZipEntryMeta {
  name: string;
  /** Uncompressed size in bytes, read from the zip central directory (cheap, no inflation needed). */
  size: number;
}

export interface LoadRequest {
  type: 'load';
  requestId: number;
  buffer: ArrayBuffer;
}

export interface LoadResponse {
  type: 'load-result';
  requestId: number;
  ok: true;
  chatText: string;
  chatEntryName: string;
  entries: ZipEntryMeta[];
}

export interface LoadErrorResponse {
  type: 'load-result';
  requestId: number;
  ok: false;
  error: string;
}

export interface GetMediaRequest {
  type: 'get-media';
  requestId: number;
  entryName: string;
}

export interface GetMediaResponse {
  type: 'get-media-result';
  requestId: number;
  ok: true;
  entryName: string;
  bytes: ArrayBuffer;
}

export interface GetMediaErrorResponse {
  type: 'get-media-result';
  requestId: number;
  ok: false;
  entryName: string;
  error: string;
}

export type WorkerRequest = LoadRequest | GetMediaRequest;
export type WorkerResponse =
  | LoadResponse
  | LoadErrorResponse
  | GetMediaResponse
  | GetMediaErrorResponse;
