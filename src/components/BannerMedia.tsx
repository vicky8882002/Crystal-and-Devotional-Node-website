import type {ImageMotionConfig} from '../lib/imageMotion.ts';
import {hasActiveMotion} from '../lib/imageMotion.ts';
import type {BannerMediaType} from '../lib/storeTypes.ts';
import {ResilientImage} from './ResilientImage.tsx';
import {SmartMotionMedia} from './SmartMotionMedia.tsx';

interface BannerMediaProps {
  mediaType?: BannerMediaType;
  imageUrl: string;
  videoUrl?: string;
  imageMotion?: ImageMotionConfig;
  alt: string;
  className?: string;
}

export function BannerMedia({
  mediaType = 'image',
  imageUrl,
  videoUrl,
  imageMotion,
  alt,
  className = '',
}: BannerMediaProps) {
  if (mediaType === 'video' && videoUrl && videoUrl.trim()) {
    if (hasActiveMotion(imageMotion)) {
      return (
        <SmartMotionMedia
          src={videoUrl}
          videoUrl={videoUrl}
          posterUrl={imageUrl || undefined}
          mediaType="video"
          motion={imageMotion}
          alt={alt}
          className={className}
          imgClassName="w-full h-full object-cover"
        />
      );
    }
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
  if (hasActiveMotion(imageMotion)) {
    return (
      <SmartMotionMedia
        src={imageUrl}
        mediaType={imageMotion?.is360 ? 'image360' : 'image'}
        motion={imageMotion}
        alt={alt}
        className={className}
        imgClassName="w-full h-full object-cover"
      />
    );
  }
  return <ResilientImage src={imageUrl} alt={alt} className={className} />;
}
