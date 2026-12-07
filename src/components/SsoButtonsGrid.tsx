import type {OAuthProviderId} from '../lib/storeTypes.ts';
import {OAUTH_PROVIDER_META} from '../lib/oauthMeta.ts';

interface SsoButtonsGridProps {
  enabledMap: Partial<Record<OAuthProviderId, boolean>>;
  busyProvider: OAuthProviderId | '';
  onSelectProvider: (provider: OAuthProviderId) => void;
  actionPrefix?: string;
}

export function SsoProviderIcon({provider, className = 'w-4 h-4 shrink-0'}: {provider: OAuthProviderId; className?: string}) {
  switch (provider) {
    case 'google':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
        </svg>
      );
    case 'microsoft':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="2" width="9" height="9" fill="#F25022" />
          <rect x="13" y="2" width="9" height="9" fill="#7FBA00" />
          <rect x="2" y="13" width="9" height="9" fill="#00A4EF" />
          <rect x="13" y="13" width="9" height="9" fill="#FFB900" />
        </svg>
      );
    case 'facebook':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#1877F2" />
          <path
            fill="#FFFFFF"
            d="M13.5 19v-6.2h2.1l.3-2.4h-2.4V8.9c0-.7.2-1.2 1.2-1.2h1.3V5.5c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.1-3.2 3.3v1.7H8.8v2.4h2.1V19h2.6z"
          />
        </svg>
      );
    case 'wordpress':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#21759B" />
          <path
            fill="#FFFFFF"
            d="M5.7 12c0 2.5 1.4 4.6 3.5 5.7L6.3 9.7C5.9 10.4 5.7 11.2 5.7 12zm10.6-.3c0-.8-.3-1.3-.5-1.7-.3-.5-.6-.9-.6-1.4 0-.6.4-1.1 1-1.1h.1c-1.1-1-2.6-1.6-4.3-1.6-2.2 0-4.2 1.1-5.3 2.9h.4c.7 0 1.8-.1 1.8-.1.4 0 .4.5.1.6 0 0-.4.1-.8.1l2.5 7.4 1.5-4.5-1.1-2.9c-.4 0-.7-.1-.7-.1-.4 0-.3-.6 0-.6 0 0 1.1.1 1.7.1.7 0 1.8-.1 1.8-.1.4 0 .4.5.1.6 0 0-.4.1-.8.1l2.5 7.3.7-2.4c.3-1 .5-1.7.5-2.3zm-4.1.9l-2 5.9c.6.2 1.3.3 2 .3.8 0 1.6-.1 2.3-.4-.1-.1-.1-.2-.1-.2l-2.2-5.6zm5.5-2.6c0 .2 0 .5-.1.7-.1.7-.3 1.5-.7 2.5l-2 5.7c1.9-1.1 3.2-3.2 3.2-5.6 0-1.2-.2-2.3-.4-3.3z"
          />
        </svg>
      );
    case 'github':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#24292F"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.38 9.38 0 0 1 12 6.94c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2z"
          />
        </svg>
      );
    case 'discord':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#5865F2"
            d="M20.3 4.4A19.7 19.7 0 0 0 15.4 2.9l-.2.5c-.2.4-.4.9-.5 1.3a18.2 18.2 0 0 0-5.4 0c-.1-.4-.3-.9-.5-1.3l-.2-.5A19.7 19.7 0 0 0 3.7 4.4C.6 9-.2 13.6.2 18.1a19.9 19.9 0 0 0 6 3c.5-.7.9-1.4 1.3-2.1-.7-.3-1.4-.6-2-1 .2-.1.3-.3.5-.4 3.9 1.8 8.1 1.8 12 0 .2.1.3.3.5.4-.6.4-1.3.7-2 1 .4.7.8 1.4 1.3 2.1a19.9 19.9 0 0 0 6-3c.5-5.2-.8-9.7-3.5-13.7zM8.7 15.3c-1.2 0-2.1-1.1-2.1-2.4 0-1.4.9-2.5 2.1-2.5 1.2 0 2.1 1.1 2.1 2.5 0 1.3-.9 2.4-2.1 2.4zm6.6 0c-1.2 0-2.1-1.1-2.1-2.4 0-1.4.9-2.5 2.1-2.5 1.2 0 2.1 1.1 2.1 2.5 0 1.3-.9 2.4-2.1 2.4z"
          />
        </svg>
      );
    case 'linkedin':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2" />
          <path
            fill="#FFFFFF"
            d="M7.3 9.5H9.8V17.5H7.3V9.5ZM8.5 5.6C9.3 5.6 10 6.3 10 7.1C10 7.9 9.3 8.5 8.5 8.5C7.7 8.5 7.1 7.9 7.1 7.1C7.1 6.3 7.7 5.6 8.5 5.6ZM11.5 9.5H13.9V10.6C14.3 9.9 15.1 9.3 16.4 9.3C18.9 9.3 19.4 10.9 19.4 13.1V17.5H16.9V13.6C16.9 12.6 16.9 11.4 15.6 11.4C14.3 11.4 14.1 12.4 14.1 13.5V17.5H11.5V9.5Z"
          />
        </svg>
      );
    case 'twitter':
      return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#111111"
            d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
          />
        </svg>
      );
  }
}

export function SsoButtonsGrid({
  enabledMap,
  busyProvider,
  onSelectProvider,
  actionPrefix = 'Continue with',
}: SsoButtonsGridProps) {
  const activeProviders = OAUTH_PROVIDER_META.filter((p) => enabledMap[p.id] !== false);
  if (activeProviders.length === 0) return null;

  return (
    <div className="space-y-3 mb-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {activeProviders.map((prov) => (
          <button
            key={prov.id}
            type="button"
            disabled={busyProvider !== ''}
            onClick={() => onSelectProvider(prov.id)}
            className="h-10 px-3 flex items-center justify-center gap-2 text-xs font-semibold text-[#1F1A16] bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#CDBEAA] rounded-md transition-colors cursor-pointer disabled:opacity-60"
          >
            <SsoProviderIcon provider={prov.id} className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {busyProvider === prov.id ? 'Connecting...' : `${actionPrefix} ${prov.shortLabel}`}
            </span>
          </button>
        ))}
      </div>

      <div className="relative py-1 flex items-center">
        <div className="flex-grow border-t border-[#E4D9C8]" />
        <span className="px-3 text-[11px] uppercase tracking-wider text-[#8C7B6B]">
          or with Email
        </span>
        <div className="flex-grow border-t border-[#E4D9C8]" />
      </div>
    </div>
  );
}
