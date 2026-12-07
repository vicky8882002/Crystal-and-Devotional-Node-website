import {Globe} from 'lucide-react';
import {useEffect} from 'react';
import {LOCALIZATION_LANGUAGES} from '../lib/validationAndPricing.ts';

declare global {
  interface Window {
    __advityaGoogleTranslateInit?: () => void;
    __advityaGtLoaded?: boolean;
    google?: {
      translate?: {
        TranslateElement?: new (
          opts: {
            pageLanguage: string;
            includedLanguages?: string;
            autoDisplay?: boolean;
            layout?: number;
          },
          containerId: string,
        ) => unknown;
      };
    };
  }
}

const INCLUDED_LANGS =
  'en,hi,sa,ta,te,bn,mr,gu,kn,ml,pa,or,fr,es,de,ja,zh-CN,ar,pt,ru,it,ko';

export function ensureGoogleTranslateMounted(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  let host = document.getElementById('google_translate_element');
  if (!host) {
    host = document.createElement('div');
    host.id = 'google_translate_element';
    host.className = 'sr-only';
    host.setAttribute('aria-hidden', 'true');
    document.body.appendChild(host);
  }

  window.__advityaGoogleTranslateInit = () => {
    const TranslateCtor = window.google?.translate?.TranslateElement;
    if (!TranslateCtor) return;
    const container = document.getElementById('google_translate_element');
    if (container && container.childElementCount === 0) {
      try {
        new TranslateCtor(
          {
            pageLanguage: 'en',
            includedLanguages: INCLUDED_LANGS,
            autoDisplay: false,
          },
          'google_translate_element',
        );
      } catch {
        // Ignore if Google Translate widget initializes twice
      }
    }
  };

  if (window.google?.translate?.TranslateElement) {
    window.__advityaGoogleTranslateInit();
    return;
  }

  if (!window.__advityaGtLoaded && !document.getElementById('advitya-gt-script')) {
    window.__advityaGtLoaded = true;
    const script = document.createElement('script');
    script.id = 'advitya-gt-script';
    script.src =
      'https://translate.google.com/translate_a/element.js?cb=__advityaGoogleTranslateInit';
    script.async = true;
    document.head.appendChild(script);
  }
}

export function triggerGooglePageTranslation(targetLang: string): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  ensureGoogleTranslateMounted();

  const normalized = targetLang || 'en';
  document.documentElement.lang = normalized;

  // Set Google Translate cookie so full DOM translates cleanly
  if (normalized === 'en') {
    document.cookie = 'googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = `googtrans=/en/en; path=/`;
  } else {
    document.cookie = `googtrans=/en/${normalized}; path=/`;
  }

  const applyCombo = (): boolean => {
    const combo = document.querySelector<HTMLSelectElement>('select.goog-te-combo');
    if (!combo) return false;
    if (combo.value !== normalized) {
      combo.value = normalized;
    }
    combo.dispatchEvent(new Event('change', {bubbles: true}));
    return true;
  };

  if (!applyCombo()) {
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (applyCombo() || attempts >= 20) {
        window.clearInterval(timer);
      }
    }, 150);
  }
}

interface GoogleTranslateControlProps {
  language: string;
  onChangeLanguage?: (lang: string) => void;
  variant?: 'header' | 'admin';
  className?: string;
}

export function GoogleTranslateControl({
  language,
  onChangeLanguage,
  variant = 'header',
  className = '',
}: GoogleTranslateControlProps) {
  useEffect(() => {
    ensureGoogleTranslateMounted();
  }, []);

  function handleSelect(langCode: string) {
    if (onChangeLanguage) onChangeLanguage(langCode);
    triggerGooglePageTranslation(langCode);
  }

  return (
    <div className={`inline-flex items-center gap-1.5 notranslate ${className}`} translate="no">
      <Globe
        className={`w-3.5 h-3.5 shrink-0 ${
          variant === 'admin' ? 'text-[#E8C67A]' : 'text-[#E8C67A]'
        }`}
        aria-hidden="true"
      />
      <select
        aria-label="Google Translate Page Language"
        title="Translate whole page via Google Translate"
        value={language}
        onChange={(e) => handleSelect(e.target.value)}
        className={
          variant === 'admin'
            ? 'bg-[#2B241E] text-[#FAF7F2] border border-white/15 rounded px-2 py-1 text-[11px] font-medium focus:outline-none cursor-pointer max-w-[155px]'
            : 'bg-[#2D251F] text-[#E4D9C8] border border-[#4A3F35] rounded px-1.5 py-0.5 text-[11px] focus:outline-none cursor-pointer max-w-[115px] sm:max-w-[140px]'
        }
      >
        {LOCALIZATION_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.name} ({lang.nativeName})
          </option>
        ))}
      </select>
    </div>
  );
}
