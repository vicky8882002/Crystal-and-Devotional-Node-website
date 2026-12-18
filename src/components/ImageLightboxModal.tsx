import {ChevronLeft, ChevronRight, Maximize2, X, ZoomIn, ZoomOut} from 'lucide-react';
import {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {ResilientImage} from './ResilientImage';

interface ImageLightboxModalProps {
  open: boolean;
  images: string[];
  initialIndex?: number;
  title?: string;
  onClose: () => void;
}

export function ImageLightboxModal({
  open,
  images,
  initialIndex = 0,
  title = 'Image Preview',
  onClose,
}: ImageLightboxModalProps) {
  const cleanImages = images.filter(Boolean);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<1 | 1.5 | 2>(1);

  useEffect(() => {
    if (!open) return;
    const bounded = Math.max(0, Math.min(cleanImages.length - 1, initialIndex));
    setIndex(bounded);
    setZoom(1);
  }, [open, initialIndex, cleanImages.length]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && cleanImages.length > 1) {
        setIndex((i) => (i + 1) % cleanImages.length);
        setZoom(1);
      } else if (e.key === 'ArrowLeft' && cleanImages.length > 1) {
        setIndex((i) => (i - 1 + cleanImages.length) % cleanImages.length);
        setZoom(1);
      }
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, cleanImages.length, onClose]);

  if (!open || cleanImages.length === 0 || typeof document === 'undefined') return null;
  const activeUrl = cleanImages[index] || cleanImages[0];
  const fileLabel = activeUrl.split('/').pop()?.split('?')[0] || title;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] h-dvh w-screen bg-black/90 backdrop-blur-xs flex flex-col justify-between p-3 sm:p-5 select-none"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 text-white max-w-6xl w-full mx-auto">
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{title}</p>
          <p className="text-[11px] text-white/70 truncate font-mono-tabular">
            {fileLabel}
            {cleanImages.length > 1 ? ` · ${index + 1} / ${cleanImages.length}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setZoom((z) => (z === 1 ? 1.5 : z === 1.5 ? 2 : 1))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
            title="Toggle Zoom"
          >
            {zoom > 1 ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
            <span>{zoom}x</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#1F1A16] hover:bg-[#FAF7F2] text-xs font-semibold shadow-sm cursor-pointer"
            aria-label="Close image preview"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center overflow-auto my-3 max-w-6xl w-full mx-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {cleanImages.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setIndex((i) => (i - 1 + cleanImages.length) % cleanImages.length);
              setZoom(1);
            }}
            className="absolute left-2 sm:left-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 cursor-pointer"
            aria-label="Previous image"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          onClick={() => setZoom((z) => (z === 1 ? 1.5 : z === 1.5 ? 2 : 1))}
          className="cursor-zoom-in flex items-center justify-center max-h-full max-w-full"
        >
          <ResilientImage
            src={activeUrl}
            alt={title}
            original
            priority
            style={{transform: `scale(${zoom})`, transformOrigin: 'center center'}}
            className="max-h-[76dvh] max-w-[92vw] w-auto h-auto object-contain rounded-lg shadow-2xl transition-transform duration-200 bg-white/5"
          />
        </div>

        {cleanImages.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setIndex((i) => (i + 1) % cleanImages.length);
              setZoom(1);
            }}
            className="absolute right-2 sm:right-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 cursor-pointer"
            aria-label="Next image"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {cleanImages.length > 1 ? (
        <div className="flex items-center justify-center gap-2 overflow-x-auto py-1 max-w-4xl mx-auto w-full">
          {cleanImages.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => {
                setIndex(idx);
                setZoom(1);
              }}
              className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 bg-white cursor-pointer transition-all ${
                idx === index ? 'border-[#D4AF37] scale-105' : 'border-white/30 opacity-65 hover:opacity-100'
              }`}
            >
              <ResilientImage
                src={url}
                alt={`${title} ${idx + 1}`}
                targetWidth={128}
                className="w-full h-full object-contain"
              />
            </button>
          ))}
        </div>
      ) : (
        <div className="text-center text-[11px] text-white/60 flex items-center justify-center gap-1.5">
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Click image to toggle zoom · Press Esc to close</span>
        </div>
      )}
    </div>,
    document.body,
  );
}
