import {useState, type CSSProperties, type ReactNode} from 'react';
import {Check, Copy} from 'lucide-react';
import {
  getLoginLayoutPreset,
  type LoginPanelPortalConfig,
} from '../lib/loginPanelDesigns.ts';
import {SmartMotionMedia} from './SmartMotionMedia.tsx';

interface LoginPanelThemedShellProps {
  config: LoginPanelPortalConfig;
  websiteName?: string;
  children: ReactNode;
  topBar?: ReactNode;
  previewMode?: boolean;
}

export function LoginPanelThemedShell({
  config,
  websiteName = 'Store',
  children,
  topBar,
  previewMode = false,
}: LoginPanelThemedShellProps) {
  const preset = getLoginLayoutPreset(config.presetId);
  const c = config.colors;
  const [copiedCode, setCopiedCode] = useState(false);

  const hasMedia =
    config.mediaType !== 'none' && Boolean((config.mediaUrl || '').trim());

  const shadowCss =
    preset.cardShadow === 'deep'
      ? '0 24px 60px rgba(0,0,0,0.22)'
      : preset.cardShadow === 'glow'
        ? `0 20px 55px rgba(0,0,0,0.38), 0 0 0 1px ${c.cardBorder}`
        : preset.cardShadow === 'soft'
          ? '0 10px 30px rgba(0,0,0,0.08)'
          : 'none';

  const handleCopyCoupon = () => {
    if (!config.offerCode) return;
    void navigator.clipboard?.writeText(config.offerCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const renderMediaLayer = (fillClass: string) => {
    if (!hasMedia) {
      return (
        <div
          className={`${fillClass} flex flex-col justify-between p-6 sm:p-8`}
          style={{
            background: `linear-gradient(145deg, ${c.panelBg} 0%, ${c.offerBg} 100%)`,
          }}
        />
      );
    }
    return (
      <div className={`relative overflow-hidden ${fillClass}`} style={{backgroundColor: c.panelBg}}>
        <SmartMotionMedia
          src={config.mediaUrl}
          videoUrl={config.mediaType === 'video' ? config.mediaUrl : undefined}
          posterUrl={config.mediaPosterUrl || undefined}
          mediaType={config.mediaType === 'none' ? 'image' : config.mediaType}
          motion={config.mediaMotion}
          alt={config.heading || websiteName}
          className="w-full h-full"
          imgClassName="object-cover"
          show360Controls={config.mediaType === 'image360' || Boolean(config.mediaMotion?.is360)}
          compactControls={previewMode}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: `rgba(0,0,0,${Math.max(0, Math.min(0.9, config.mediaOverlayOpacity / 100)).toFixed(2)})`,
          }}
        />
      </div>
    );
  };

  const renderOfferBlock = (compact = false) => {
    if (!config.offerEnabled && !config.trustPoints.length && !config.badgeText) return null;
    return (
      <div className="space-y-4">
        {config.badgeText && (
          <p
            className="text-xs font-medium tracking-wide"
            style={{color: c.offerAccent}}
          >
            {config.badgeText}
          </p>
        )}
        {config.offerEnabled && (config.offerTitle || config.offerDescription) && (
          <div
            className={`${compact ? 'p-4' : 'p-5'} rounded-xl border`}
            style={{
              backgroundColor: c.offerBg,
              borderColor: 'rgba(255,255,255,0.14)',
              color: c.offerText,
            }}
          >
            {config.offerKicker && (
              <p
                className="text-[11px] font-semibold tracking-wide mb-1"
                style={{color: c.offerAccent}}
              >
                {config.offerKicker}
              </p>
            )}
            {config.offerTitle && (
              <h3 className={`${compact ? 'text-base' : 'text-xl'} font-semibold leading-snug`}>
                {config.offerTitle}
              </h3>
            )}
            {config.offerDescription && (
              <p className="text-xs opacity-90 mt-1.5 leading-relaxed">
                {config.offerDescription}
              </p>
            )}
            {(config.offerCode || config.offerCtaText) && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {config.offerCode && (
                  <button
                    type="button"
                    onClick={handleCopyCoupon}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono font-semibold border cursor-pointer"
                    style={{
                      borderColor: c.offerAccent,
                      color: c.offerAccent,
                      backgroundColor: 'rgba(0,0,0,0.2)',
                    }}
                  >
                    <span>{config.offerCode}</span>
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
                {config.offerCtaText && (
                  <a
                    href={config.offerCtaUrl || '#'}
                    onClick={(e) => {
                      if (!config.offerCtaUrl || previewMode) e.preventDefault();
                    }}
                    className="no-theme-link inline-flex items-center px-3 py-1.5 rounded-md text-xs font-semibold"
                    style={{
                      backgroundColor: c.offerAccent,
                      color: '#161412',
                    }}
                  >
                    {config.offerCtaText}
                  </a>
                )}
              </div>
            )}
          </div>
        )}
        {config.trustPoints.length > 0 && (
          <ul className="space-y-1.5 text-xs opacity-90" style={{color: c.offerText}}>
            {config.trustPoints.slice(0, 5).map((pt, idx) => (
              <li key={`${pt}-${idx}`} className="flex items-start gap-2">
                <span aria-hidden="true" style={{color: c.offerAccent}}>
                  ·
                </span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  const brandHeader = (
    <div className="flex items-center gap-3 mb-4">
      {config.logoUrl && (
        <img
          src={config.logoUrl}
          alt={websiteName}
          referrerPolicy="no-referrer"
          className="h-9 w-auto max-w-[140px] object-contain"
        />
      )}
      {config.showBrandName && (
        <span className="font-display text-lg font-semibold tracking-tight" style={{color: c.headingColor}}>
          {websiteName}
        </span>
      )}
    </div>
  );

  const formCardVars: CSSProperties = {
    ['--login-page-bg' as string]: c.pageBg,
    ['--login-card-bg' as string]: c.cardBg,
    ['--login-card-border' as string]: c.cardBorder,
    ['--login-heading' as string]: c.headingColor,
    ['--login-text' as string]: c.textColor,
    ['--login-muted' as string]: c.mutedColor,
    ['--login-accent' as string]: c.accentColor,
    ['--login-accent-fg' as string]: c.accentTextColor,
    ['--login-input-bg' as string]: c.inputBg,
    ['--login-input-border' as string]: c.inputBorder,
    ['--login-input-text' as string]: c.inputText,
    ['--login-btn-hover' as string]: c.buttonHoverBg,
  };

  const splitColsClass =
    preset.splitRatio === '40/60'
      ? 'lg:grid-cols-12'
      : preset.splitRatio === '60/40'
        ? 'lg:grid-cols-12'
        : preset.splitRatio === '45/55'
          ? 'lg:grid-cols-11'
          : preset.splitRatio === '55/45'
            ? 'lg:grid-cols-11'
            : 'lg:grid-cols-2';

  const mediaSpan =
    preset.splitRatio === '40/60'
      ? preset.mediaPosition === 'left'
        ? 'lg:col-span-5'
        : 'lg:col-span-7'
      : preset.splitRatio === '60/40'
        ? preset.mediaPosition === 'left'
          ? 'lg:col-span-7'
          : 'lg:col-span-5'
        : preset.splitRatio === '45/55'
          ? 'lg:col-span-5'
          : preset.splitRatio === '55/45'
            ? 'lg:col-span-6'
            : '';

  const formSpan =
    preset.splitRatio === '40/60'
      ? preset.mediaPosition === 'left'
        ? 'lg:col-span-7'
        : 'lg:col-span-5'
      : preset.splitRatio === '60/40'
        ? preset.mediaPosition === 'left'
          ? 'lg:col-span-5'
          : 'lg:col-span-7'
        : preset.splitRatio === '45/55'
          ? 'lg:col-span-6'
          : preset.splitRatio === '55/45'
            ? 'lg:col-span-5'
            : '';

  const slimBanner = config.offerEnabled && config.offerBannerText ? (
    <div
      className="w-full px-4 py-2 text-center text-xs font-medium"
      style={{backgroundColor: c.offerBg, color: c.offerText}}
    >
      {config.offerBannerUrl ? (
        <a
          href={config.offerBannerUrl}
          onClick={(e) => {
            if (previewMode) e.preventDefault();
          }}
          className="no-theme-link hover:underline"
          style={{color: c.offerText}}
        >
          {config.offerBannerText}
        </a>
      ) : (
        <span>{config.offerBannerText}</span>
      )}
    </div>
  ) : null;

  const themedFormSlot = (
    <div
      className={`login-themed-form-slot ${preset.surfaceStyle === 'double-frame' ? 'p-1.5 border' : ''}`}
      style={{
        borderColor: c.cardBorder,
        borderRadius: `${preset.cardRadius}px`,
      }}
    >
      <div
        className={previewMode ? 'p-5' : 'p-6 sm:p-8'}
        style={{
          color: c.textColor,
        }}
      >
        {(config.logoUrl || config.showBrandName) && brandHeader}
        {children}
        {config.footerText && (
          <p
            className="mt-5 pt-4 border-t text-[11px] leading-relaxed"
            style={{
              borderColor: c.cardBorder,
              color: c.mutedColor,
            }}
          >
            {config.footerText}
          </p>
        )}
      </div>
    </div>
  );

  // LAYOUT 1: Full-Bleed Atmospheric Backdrop / Frosted Glass / Corner Docked
  if (preset.mediaPosition === 'background') {
    const alignClass =
      preset.cardAlign === 'left'
        ? 'justify-start'
        : preset.cardAlign === 'right'
          ? 'justify-end'
          : 'justify-center';
    return (
      <div
        className={`relative w-full overflow-hidden flex flex-col ${previewMode ? 'min-h-[540px]' : 'min-h-[76vh]'}`}
        style={{...formCardVars, backgroundColor: c.pageBg}}
      >
        {slimBanner}
        {topBar && <div className="relative z-20 px-4 pt-4">{topBar}</div>}
        <div className="absolute inset-0 z-0">{renderMediaLayer('w-full h-full')}</div>
        <div className={`relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 py-8 sm:py-12 flex items-center ${alignClass}`}>
          <div
            className={`w-full ${config.offerEnabled && !previewMode ? 'max-w-4xl grid grid-cols-1 lg:grid-cols-12 overflow-hidden' : 'max-w-lg'} ${preset.surfaceStyle === 'glass' ? 'backdrop-blur-xl' : ''}`}
            style={{
              backgroundColor: c.cardBg,
              border: `1px solid ${c.cardBorder}`,
              borderRadius: `${preset.cardRadius}px`,
              boxShadow: shadowCss,
            }}
          >
            {config.offerEnabled && !previewMode && (
              <div
                className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-center"
                style={{backgroundColor: c.offerBg, color: c.offerText}}
              >
                {renderOfferBlock(true)}
              </div>
            )}
            <div className={config.offerEnabled && !previewMode ? 'lg:col-span-7' : ''}>
              {themedFormSlot}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // LAYOUT 2: Top Hero Banner / Minimal Luxury Centered
  if (preset.mediaPosition === 'top') {
    return (
      <div
        className={`w-full flex flex-col ${previewMode ? 'min-h-[540px]' : 'min-h-[76vh]'}`}
        style={{...formCardVars, backgroundColor: c.pageBg}}
      >
        {slimBanner}
        {topBar && <div className="w-full max-w-3xl mx-auto px-4 pt-4">{topBar}</div>}
        <div className="flex-1 w-full max-w-3xl mx-auto px-4 py-8 sm:py-10 flex flex-col justify-center">
          <div
            className="w-full overflow-hidden"
            style={{
              backgroundColor: c.cardBg,
              border: `1px solid ${c.cardBorder}`,
              borderRadius: `${preset.cardRadius}px`,
              boxShadow: shadowCss,
            }}
          >
            {(hasMedia || config.offerEnabled) && (
              <div className="relative w-full min-h-[170px] sm:min-h-[210px] overflow-hidden flex items-end">
                {renderMediaLayer('absolute inset-0')}
                <div className="relative z-10 w-full p-5 sm:p-6 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                  {renderOfferBlock(true)}
                </div>
              </div>
            )}
            {themedFormSlot}
          </div>
        </div>
      </div>
    );
  }

  // LAYOUT 3: Split Left / Split Right (includes Offer Dual, Dark Vault, Editorial Frame)
  const mediaEl = (
    <div
      className={`relative min-h-[220px] ${previewMode ? 'lg:min-h-[420px]' : 'lg:min-h-[560px]'} flex flex-col justify-end overflow-hidden ${mediaSpan}`}
      style={{backgroundColor: c.panelBg}}
    >
      {renderMediaLayer('absolute inset-0')}
      <div className="relative z-10 p-6 sm:p-8 bg-gradient-to-t from-black/80 via-black/35 to-transparent">
        {renderOfferBlock(previewMode)}
      </div>
    </div>
  );

  const formEl = (
    <div className={`flex flex-col justify-center ${formSpan}`} style={{backgroundColor: c.cardBg}}>
      {themedFormSlot}
    </div>
  );

  return (
    <div
      className={`w-full flex flex-col ${previewMode ? 'min-h-[540px]' : 'min-h-[76vh]'}`}
      style={{...formCardVars, backgroundColor: c.pageBg}}
    >
      {slimBanner}
      {topBar && <div className="w-full max-w-6xl mx-auto px-4 pt-4">{topBar}</div>}
      <div className="flex-1 w-full max-w-6xl mx-auto px-4 py-8 sm:py-12 flex items-center justify-center">
        <div
          className={`w-full grid grid-cols-1 items-stretch ${splitColsClass} overflow-hidden`}
          style={{
            backgroundColor: c.cardBg,
            border: `1px solid ${c.cardBorder}`,
            borderRadius: `${preset.cardRadius}px`,
            boxShadow: shadowCss,
          }}
        >
          {preset.mediaPosition === 'right' ? (
            <>
              {formEl}
              {mediaEl}
            </>
          ) : (
            <>
              {mediaEl}
              {formEl}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
