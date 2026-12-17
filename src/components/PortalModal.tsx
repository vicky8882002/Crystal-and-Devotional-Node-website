import {useEffect, type ReactNode} from 'react';
import {createPortal} from 'react-dom';

interface PortalModalProps {
  open?: boolean;
  onClose: () => void;
  ariaLabel?: string;
  zIndexClass?: string;
  backdropClassName?: string;
  children: ReactNode;
}

/**
 * Renders modals directly into `document.body` so sticky headers or parent
 * stacking contexts (e.g. z-20 workspace containers) never cover the modal or
 * its Close button.
 */
export function PortalModal({
  open = true,
  onClose,
  ariaLabel,
  zIndexClass = 'z-[9999]',
  backdropClassName = 'bg-black/60 backdrop-blur-[1px]',
  children,
}: PortalModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClass} ${backdropClassName} flex items-center justify-center p-3 sm:p-5 overflow-y-auto`}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </div>,
    document.body,
  );
}
