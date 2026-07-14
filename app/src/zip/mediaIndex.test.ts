import { describe, expect, it } from 'vitest';
import { buildMediaResolver } from './mediaIndex';

describe('buildMediaResolver', () => {
  it('resolves an exact filename match', () => {
    const resolver = buildMediaResolver([{ name: '00000005-AUDIO-2020-07-23.opus', size: 1234 }]);
    const ref = resolver.resolve('00000005-AUDIO-2020-07-23.opus');
    expect(ref.status).toBe('resolved');
    if (ref.status === 'resolved') {
      expect(ref.mimeType).toBe('audio/ogg; codecs=opus');
      expect(ref.sizeBytes).toBe(1234);
    }
  });

  it('resolves by basename when the zip nests media under a folder', () => {
    const resolver = buildMediaResolver([{ name: 'Media/photo.jpg', size: 500 }]);
    const ref = resolver.resolve('photo.jpg');
    expect(ref.status).toBe('resolved');
    if (ref.status === 'resolved') expect(ref.zipEntryPath).toBe('Media/photo.jpg');
  });

  it('reports missing media when no entry matches', () => {
    const resolver = buildMediaResolver([{ name: 'photo.jpg', size: 500 }]);
    expect(resolver.resolve('video.mp4').status).toBe('missing');
  });
});
