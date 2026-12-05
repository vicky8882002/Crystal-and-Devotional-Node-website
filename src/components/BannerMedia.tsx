import type {BannerMediaType} from '../lib/storeTypes.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface BannerMediaProps {
  mediaType?: BannerMediaType;
  imageUrl: string;
  videoUrl?: string;
  alt: string;
  className?: string;
}

export function BannerMedia({
  mediaType = 'image',
  imageUrl,
  videoUrl,
  alt,
  className = '',
}: BannerMediaProps) {
  if (mediaType === 'video' && videoUrl && videoUrl.trim()) {
    return (
      <video
        src={videoUrl}
        poster={imageUrl || undefined}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={alt}
        className={className}
      />
    );
  }
  return <ResilientImage src={imageUrl} alt={alt} className={className} />;
}
