import type { ImageReference } from '@dmm/shared/types';

interface ImageDisplayProps {
  images: ImageReference[];
}

export function ImageDisplay({ images }: ImageDisplayProps) {
  if (images.length === 0) return null;

  return (
    <div className="images">
      {images.map((image) => (
        <img
          key={image.id}
          src={image.serverPath}
          alt={image.altText}
          className="item-image"
          loading="lazy"
        />
      ))}
    </div>
  );
}
