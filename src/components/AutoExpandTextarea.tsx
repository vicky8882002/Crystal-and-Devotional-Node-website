import {forwardRef, useEffect, useRef, type TextareaHTMLAttributes} from 'react';

interface AutoExpandTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  minRows?: number;
}

export const AutoExpandTextarea = forwardRef<HTMLTextAreaElement, AutoExpandTextareaProps>(
  function AutoExpandTextarea({minRows = 2, className = '', value, onChange, ...rest}, forwardedRef) {
    const innerRef = useRef<HTMLTextAreaElement | null>(null);

    const resize = (el: HTMLTextAreaElement | null) => {
      if (!el) return;
      el.style.height = 'auto';
      const minHeight = Math.max(44, minRows * 24 + 14);
      el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`;
    };

    useEffect(() => {
      resize(innerRef.current);
    });

    return (
      <textarea
        ref={(node) => {
          innerRef.current = node;
          if (typeof forwardedRef === 'function') {
            forwardedRef(node);
          } else if (forwardedRef) {
            forwardedRef.current = node;
          }
          if (node) resize(node);
        }}
        rows={minRows}
        value={value}
        onChange={(e) => {
          resize(e.currentTarget);
          onChange?.(e);
        }}
        className={`overflow-hidden resize-none transition-[height] duration-75 ${className}`}
        {...rest}
      />
    );
  },
);
