import { useState } from 'react';
import { Camera } from 'lucide-react';
import type { PhotoSourceType } from '../types/farm';

interface FarmImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  photoSource?: PhotoSourceType;
  photoAttribution?: string;
  showSourceCaption?: boolean;
}

export function FarmImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  photoSource,
  photoAttribution,
  showSourceCaption = false,
}: FarmImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="w-full h-full bg-[#ECE9E1] flex flex-col items-center justify-center p-6 text-center text-[#5C5E56]">
        <Camera className="w-7 h-7 mb-2 text-[#1B4D3E]/60" aria-hidden="true" />
        <p className="text-sm font-medium text-[#181A16]">
          {fallbackTitle || alt}
        </p>
        <p className="text-xs text-[#5C5E56] mt-1">
          Photograph unavailable
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#ECE9E1]">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={className}
      />
      {showSourceCaption && (photoAttribution || photoSource) && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3.5 pt-8 pb-2.5 pointer-events-none">
          <p className="text-[11px] leading-snug text-white/90 truncate">
            {photoSource === 'owner_upload'
              ? 'Farm owner photograph · OgunGreen Farms'
              : photoAttribution || 'Reference photograph · Wikimedia Commons'}
          </p>
        </div>
      )}
    </div>
  );
}
