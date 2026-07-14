import { formatFileSize } from './dateFormat';
import { useMediaUrl } from './useMediaUrl';
import type { MediaMessage } from '../parser/types';

function MissingMedia({ fileName }: { fileName: string }) {
  return (
    <div className="media-missing">
      <span className="media-missing-icon" aria-hidden="true">
        ⚠️
      </span>
      <div>
        <div className="media-missing-title">Media not included in export</div>
        <div className="media-missing-filename">{fileName}</div>
      </div>
    </div>
  );
}

export function MediaContent({ message }: { message: MediaMessage }) {
  const { media, mediaKind, fileName } = message;

  if (media.status === 'missing') {
    return <MissingMedia fileName={fileName} />;
  }

  return <ResolvedMedia media={media} mediaKind={mediaKind} fileName={fileName} />;
}

function ResolvedMedia({
  media,
  mediaKind,
  fileName,
}: {
  media: Extract<MediaMessage['media'], { status: 'resolved' }>;
  mediaKind: MediaMessage['mediaKind'];
  fileName: string;
}) {
  const { url, loading, error } = useMediaUrl(media);

  if (error) {
    return <div className="media-error">Failed to load media: {error}</div>;
  }

  if (loading || !url) {
    return (
      <div className={`media-placeholder media-placeholder--${mediaKind}`}>
        <span className="media-spinner" aria-hidden="true" />
      </div>
    );
  }

  switch (mediaKind) {
    case 'image':
      return <img className="media-image" src={url} alt={fileName} loading="lazy" />;
    case 'sticker':
      return <img className="media-sticker" src={url} alt="Sticker" loading="lazy" />;
    case 'video':
      return <video className="media-video" src={url} controls preload="metadata" />;
    case 'audio':
      return <audio className="media-audio" src={url} controls preload="metadata" />;
    case 'document':
    case 'other':
    default:
      return (
        <a className="media-document" href={url} download={fileName} target="_blank" rel="noreferrer">
          <span className="media-document-icon" aria-hidden="true">
            📄
          </span>
          <div>
            <div className="media-document-name">{fileName}</div>
            <div className="media-document-size">{formatFileSize(media.sizeBytes)}</div>
          </div>
        </a>
      );
  }
}
