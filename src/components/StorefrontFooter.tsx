import {
  ArrowRight,
  Clock,
  CreditCard,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import {useState, type FormEvent} from 'react';
import {getFooterStylePreset} from '../lib/designPresets.ts';
import type {
  BrandLogoPreset,
  BrandLogoStyleConfig,
  FooterBuilderConfig,
  FooterRowConfig,
  FooterWidget,
  SocialPlatform,
  ThemeTypographyAndColorConfig,
} from '../lib/storeTypes.ts';
import {DEFAULT_FOOTER_BUILDER, isThemeFieldOverridden} from '../lib/themeAndBuilder.ts';
import type {ActiveRoute} from './Navbar.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {InteractiveVideoEmbed, parseAndRenderShortcodes} from './RichContentAndElementor.tsx';
import {BrandLockup, MenuIconGraphic} from './SacredArt.tsx';

interface StorefrontFooterProps {
  websiteName: string;
  websiteTagline: string;
  brandLogoUrl?: string;
  brandLogoPreset?: BrandLogoPreset;
  brandLogoStyle?: BrandLogoStyleConfig;
  footerConfig?: FooterBuilderConfig;
  theme?: ThemeTypographyAndColorConfig;
  customerSignedIn?: boolean;
  onNavigate: (route: ActiveRoute) => void;
}

function safeHref(url?: string): string | undefined {
  const s = String(url || '').trim();
  if (!s) return undefined;
  if (s.startsWith('/')) return s;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return s;
  } catch {
    return undefined;
  }
  return undefined;
}

function SocialGlyph({platform}: {platform: SocialPlatform}) {
  switch (platform) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current stroke-[1.9]" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4v2.2H8v3h2.4V21h3.1z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3-5.2 3z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current stroke-[1.9]" aria-hidden="true">
          <path d="M20 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20l1.1-4.3A8.5 8.5 0 1 1 20 11.5z" />
          <path d="M9.5 9.2c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .4-.1.6l-.4.5c.4.8 1.1 1.5 1.9 1.9l.5-.4c.2-.1.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .4-.4.9-1 1-1 .1-2.5-.3-4.2-2-1.7-1.7-2.1-3.2-2-4.2.1-.3.2-.5.3-.6z" />
        </svg>
      );
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M18.2 3h3l-6.6 7.5L22 21h-5.8l-4.5-6-5.2 6H3.4l7-8L3 3h6l4.1 5.5L18.2 3z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M6.5 8.5a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6zM4.9 10h3.2v9.5H4.9V10zm5.3 0h3v1.3h.1c.4-.8 1.5-1.6 3-1.6 3.2 0 3.8 2.1 3.8 4.8v5h-3.2v-4.4c0-1.1 0-2.4-1.5-2.4s-1.7 1.2-1.7 2.3v4.5h-3.2V10z" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.1-2 .1-2.9l1-4.3s-.3-.5-.3-1.3c0-1.2.7-2.1 1.6-2.1.7 0 1.1.5 1.1 1.2 0 .7-.5 1.8-.7 2.8-.2.9.4 1.6 1.3 1.6 1.5 0 2.7-1.6 2.7-4 0-2.1-1.5-3.5-3.6-3.5-2.5 0-3.9 1.8-3.9 3.8 0 .7.3 1.5.7 2 .1.1.1.2.1.3l-.3 1c0 .2-.1.2-.3.1-1.2-.6-1.9-2.3-1.9-3.7 0-3 2.2-5.8 6.4-5.8 3.4 0 6 2.4 6 5.6 0 3.4-2.1 6-5.1 6-1 0-1.9-.5-2.2-1.1l-.6 2.3c-.2.8-.8 1.9-1.2 2.5A10 10 0 1 0 12 2z" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M21.2 4.3 3.4 11.2c-1.2.5-1.2 1.2-.2 1.5l4.6 1.4 10.6-6.7c.5-.3.9-.1.6.2l-8.6 7.8-.3 4.8c.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.8-1.3z" />
        </svg>
      );
  }
}

export function StorefrontFooter({
  websiteName,
  websiteTagline,
  brandLogoUrl,
  brandLogoPreset = 'lotus',
  brandLogoStyle,
  footerConfig,
  theme,
  customerSignedIn,
  onNavigate,
}: StorefrontFooterProps) {
  const [nlEmail, setNlEmail] = useState('');
  const [nlBusy, setNlBusy] = useState(false);
  const [nlStatus, setNlStatus] = useState<{ok: boolean; msg: string} | null>(null);

  const cfg: FooterBuilderConfig = {
    ...DEFAULT_FOOTER_BUILDER,
    ...(footerConfig || {}),
    rows:
      footerConfig && Array.isArray(footerConfig.rows) && footerConfig.rows.length > 0
        ? footerConfig.rows
        : DEFAULT_FOOTER_BUILDER.rows,
  };

  const preset = getFooterStylePreset(cfg.styleId || 1);

  const bgColor = cfg.customColorsEnabled
    ? cfg.bgColor || preset.bgColor
    : isThemeFieldOverridden(theme, 'footerBgColor')
      ? theme?.footerBgColor || preset.bgColor
      : preset.bgColor || theme?.footerBgColor || '#F3ECE1';
  const textColor = cfg.customColorsEnabled
    ? cfg.textColor || preset.textColor
    : isThemeFieldOverridden(theme, 'footerTextColor')
      ? theme?.footerTextColor || preset.textColor
      : preset.textColor || theme?.footerTextColor || '#1F1A16';
  const linkColor = cfg.customColorsEnabled
    ? cfg.linkColor || preset.linkColor
    : isThemeFieldOverridden(theme, 'footerLinkColor')
      ? theme?.footerLinkColor || preset.linkColor
      : isThemeFieldOverridden(theme, 'linkColor')
        ? theme?.linkColor || preset.linkColor
        : preset.linkColor || theme?.footerLinkColor || '#4A3F35';
  const accentColor = cfg.customColorsEnabled
    ? cfg.accentColor || preset.accentColor
    : isThemeFieldOverridden(theme, 'primaryAccentColor')
      ? theme?.primaryAccentColor || preset.accentColor
      : preset.accentColor;
  const borderColor = cfg.customColorsEnabled
    ? cfg.borderColor || preset.borderColor
    : isThemeFieldOverridden(theme, 'cardBorderColor')
      ? theme?.cardBorderColor || preset.borderColor
      : preset.borderColor;

  async function handleNewsletterSubmit(e: FormEvent) {
    e.preventDefault();
    setNlStatus(null);
    const trimmed = nlEmail.trim();
    if (!trimmed.includes('@')) {
      setNlStatus({ok: false, msg: 'Enter a valid email address.'});
      return;
    }
    setNlBusy(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: trimmed, source: 'footer_newsletter'}),
      });
      const data = (await res.json()) as {ok?: boolean; message?: string; error?: string};
      if (res.ok) {
        setNlEmail('');
        setNlStatus({ok: true, msg: data.message || 'Subscribed cleanly!'});
      } else {
        setNlStatus({ok: false, msg: data.error || 'Could not subscribe.'});
      }
    } catch {
      setNlStatus({ok: false, msg: 'Network error subscribing to newsletter.'});
    } finally {
      setNlBusy(false);
    }
  }

  function gridClassForCols(count: number): string {
    switch (count) {
      case 1:
        return 'grid-cols-1';
      case 2:
        return 'grid-cols-1 md:grid-cols-2';
      case 3:
        return 'grid-cols-1 md:grid-cols-3';
      case 5:
        return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5';
      case 6:
        return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6';
      case 4:
      default:
        return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    }
  }

  function renderWidget(w: FooterWidget, rowLinkColor: string, rowTextColor: string) {
    const widgetAlign =
      w.align === 'center' ? 'text-center items-center' : w.align === 'right' ? 'text-right items-end' : 'text-left items-start';
    const cardWrapStyle =
      w.bgColor || w.paddingPx || w.borderRadiusPx
        ? {
            backgroundColor: w.bgColor || undefined,
            color: w.textColor || rowTextColor,
            padding: w.paddingPx ? `${w.paddingPx}px` : undefined,
            borderRadius: w.borderRadiusPx ? `${w.borderRadiusPx}px` : undefined,
          }
        : {color: w.textColor || rowTextColor};

    const elevatedClass = preset.archetype.cardElevation
      ? 'p-4 rounded-xl border'
      : '';
    const elevatedStyle = preset.archetype.cardElevation
      ? {
          backgroundColor: w.bgColor || preset.surfaceBgColor,
          borderColor,
          ...cardWrapStyle,
        }
      : cardWrapStyle;

    switch (w.type) {
      case 'brand_about':
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col gap-2.5 ${widgetAlign} ${elevatedClass}`}>
            <BrandLockup
              websiteName={websiteName}
              websiteTagline={websiteTagline}
              brandLogoUrl={brandLogoUrl}
              brandLogoPreset={brandLogoPreset}
              logoStyle={brandLogoStyle}
              defaultTitleColor={rowTextColor}
              defaultSubtextColor={accentColor}
              compact
            />
            {w.title && <p className="text-xs font-semibold uppercase tracking-wider opacity-80">{w.title}</p>}
            {w.text && <p className="text-xs leading-relaxed opacity-85">{w.text}</p>}
          </div>
        );

      case 'links':
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col gap-2 ${widgetAlign} ${elevatedClass}`}>
            {w.title && (
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{color: accentColor}}>
                {w.title}
              </h3>
            )}
            <ul className="space-y-1.5 w-full">
              {(w.links || []).map((lnk) => {
                const ext = safeHref(lnk.externalUrl);
                if (lnk.linkType === 'external' && ext) {
                  return (
                    <li key={lnk.id}>
                      <a
                        href={ext}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{color: rowLinkColor}}
                        className="text-xs font-medium hover:underline inline-flex items-center gap-1"
                      >
                        <span>{lnk.label}</span>
                      </a>
                    </li>
                  );
                }
                return (
                  <li key={lnk.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (lnk.linkType === 'category') {
                          onNavigate({page: 'category', slug: lnk.categorySlug || 'all'});
                        } else if (lnk.linkType === 'page') {
                          onNavigate({page: 'page', slug: lnk.pageSlug || 'journal'});
                        } else if (lnk.linkType !== 'external') {
                          onNavigate({page: lnk.linkType});
                        }
                      }}
                      style={{color: rowLinkColor}}
                      className="text-xs font-medium hover:underline cursor-pointer text-left"
                    >
                      {lnk.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );

      case 'contact':
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col gap-2 ${widgetAlign} ${elevatedClass}`}>
            {w.title && (
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{color: accentColor}}>
                {w.title}
              </h3>
            )}
            <div className="space-y-2 text-xs opacity-90">
              {w.contactPhone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 shrink-0" style={{color: accentColor}} />
                  <span>{w.contactPhone}</span>
                </p>
              )}
              {w.contactEmail && (
                <p className="flex items-center gap-2 break-all">
                  <Mail className="w-3.5 h-3.5 shrink-0" style={{color: accentColor}} />
                  <span>{w.contactEmail}</span>
                </p>
              )}
              {w.contactAddress && (
                <p className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{color: accentColor}} />
                  <span>{w.contactAddress}</span>
                </p>
              )}
              {w.contactHours && (
                <p className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 shrink-0" style={{color: accentColor}} />
                  <span>{w.contactHours}</span>
                </p>
              )}
            </div>
          </div>
        );

      case 'social':
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col gap-2.5 ${widgetAlign} ${elevatedClass}`}>
            {w.title && (
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{color: accentColor}}>
                {w.title}
              </h3>
            )}
            {w.text && <p className="text-xs leading-relaxed opacity-85">{w.text}</p>}
            <div className="flex flex-wrap gap-2">
              {(w.socialLinks || []).map((soc) => {
                const href = safeHref(soc.url) || '#';
                return (
                  <a
                    key={soc.id}
                    href={href}
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    title={soc.label || soc.platform}
                    style={{
                      borderColor,
                      color: rowLinkColor,
                      backgroundColor: preset.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)',
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold hover:opacity-80 transition-opacity"
                  >
                    <SocialGlyph platform={soc.platform} />
                    <span>{soc.label || soc.platform}</span>
                  </a>
                );
              })}
            </div>
          </div>
        );

      case 'newsletter':
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col gap-2.5 ${widgetAlign} ${elevatedClass}`}>
            {w.title && (
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{color: accentColor}}>
                {w.title}
              </h3>
            )}
            {w.text && <p className="text-xs leading-relaxed opacity-85">{w.text}</p>}
            <form onSubmit={handleNewsletterSubmit} className="w-full flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                required
                value={nlEmail}
                onChange={(e) => setNlEmail(e.target.value)}
                placeholder={w.newsletterPlaceholder || 'Enter your email'}
                className="flex-1 min-w-0 px-3 py-2 text-xs rounded-md border border-[#CDBEAA] bg-white text-[#1F1A16] placeholder:text-[#8C7E70]"
              />
              <button
                type="submit"
                disabled={nlBusy}
                style={{backgroundColor: accentColor, color: preset.isDark ? '#1F1A16' : '#FFFFFF'}}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold hover:opacity-90 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{nlBusy ? '...' : w.newsletterButtonText || 'Subscribe'}</span>
              </button>
            </form>
            {nlStatus && (
              <p className={`text-[11px] font-medium ${nlStatus.ok ? 'text-emerald-600' : 'text-rose-600'}`}>
                {nlStatus.msg}
              </p>
            )}
          </div>
        );

      case 'video':
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col gap-2 w-full ${widgetAlign} ${elevatedClass}`}>
            {w.title && (
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{color: accentColor}}>
                {w.title}
              </h3>
            )}
            {w.videoUrl && (
              <InteractiveVideoEmbed
                url={w.videoUrl}
                title={w.title}
                autoplay={Boolean(w.videoAutoplay)}
                muted={Boolean(w.videoMuted)}
                loop={Boolean(w.videoLoop)}
                controls={w.videoControls !== false}
              />
            )}
          </div>
        );

      case 'image':
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col gap-2 w-full ${widgetAlign} ${elevatedClass}`}>
            {w.title && (
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{color: accentColor}}>
                {w.title}
              </h3>
            )}
            {w.imageUrl && (
              <div
                style={{borderRadius: `${w.borderRadiusPx ?? 10}px`, borderColor}}
                className="overflow-hidden border aspect-[16/9] w-full bg-black/10"
              >
                <ResilientImage
                  src={w.imageUrl}
                  alt={w.title || websiteName}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        );

      case 'heading':
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col gap-1.5 ${widgetAlign} ${elevatedClass}`}>
            <div className="inline-flex items-center gap-2">
              {w.iconKey && w.iconKey !== 'none' && (
                <MenuIconGraphic iconKey={w.iconKey} className="w-4 h-4" />
              )}
              <h3 className="font-display text-lg font-semibold">{w.title || 'Heading'}</h3>
            </div>
          </div>
        );

      case 'text':
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col gap-1.5 ${widgetAlign} ${elevatedClass}`}>
            {w.title && (
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{color: accentColor}}>
                {w.title}
              </h3>
            )}
            <p className="text-xs leading-relaxed opacity-85">{w.text}</p>
          </div>
        );

      case 'button': {
        const href = safeHref(w.buttonUrl);
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col ${widgetAlign} ${elevatedClass}`}>
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                style={{backgroundColor: accentColor, color: preset.isDark ? '#1F1A16' : '#FFFFFF'}}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold hover:opacity-90"
              >
                {w.iconKey && w.iconKey !== 'none' && (
                  <MenuIconGraphic iconKey={w.iconKey} className="w-3.5 h-3.5" />
                )}
                <span>{w.buttonLabel || 'Explore'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate({page: 'category', slug: w.buttonCategorySlug || 'all'})}
                style={{backgroundColor: accentColor, color: preset.isDark ? '#1F1A16' : '#FFFFFF'}}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                {w.iconKey && w.iconKey !== 'none' && (
                  <MenuIconGraphic iconKey={w.iconKey} className="w-3.5 h-3.5" />
                )}
                <span>{w.buttonLabel || 'Explore Collection'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      }

      case 'payment_badges':
        return (
          <div key={w.id} style={elevatedStyle} className={`flex flex-col gap-2 ${widgetAlign} ${elevatedClass}`}>
            {w.title && (
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{color: accentColor}}>
                {w.title}
              </h3>
            )}
            <div className="flex flex-wrap gap-1.5">
              {(w.paymentLabels || ['Razorpay', 'UPI', 'Cash on Delivery', 'Fast & Secure Shipping']).map(
                (lbl, idx) => (
                  <span
                    key={`${lbl}-${idx}`}
                    style={{borderColor}}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border opacity-90"
                  >
                    <CreditCard className="w-3 h-3 opacity-70" />
                    <span>{lbl}</span>
                  </span>
                ),
              )}
            </div>
          </div>
        );

      case 'shortcode':
        return (
          <div key={w.id} style={elevatedStyle} className={`w-full ${elevatedClass}`}>
            {w.title && (
              <h3 className="text-xs font-bold uppercase tracking-wider mb-2" style={{color: accentColor}}>
                {w.title}
              </h3>
            )}
            {parseAndRenderShortcodes(w.shortcodeText || '', {
              onNavigateCategory: (slug) => onNavigate({page: 'category', slug}),
            })}
          </div>
        );

      default:
        return null;
    }
  }

  return (
    <footer
      style={{
        backgroundColor: bgColor,
        color: textColor,
        borderColor,
      }}
      className="border-t relative z-20"
    >
      {/* Pre-Footer Promotional Strip when archetype uses full_bleed_hero_cta */}
      {preset.archetype.layoutMode === 'full_bleed_hero_cta' && (
        <div
          style={{backgroundColor: accentColor, color: preset.isDark ? '#1F1A16' : '#FAF7F2'}}
          className="py-5 px-3.5 sm:px-5 md:px-6 min-[1501px]:px-8"
        >
          <div className="w-full min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <p className="font-display text-xl font-bold">{websiteName} Concierge Dispatch</p>
              <p className="text-xs opacity-90">
                {websiteTagline.trim() ? `${websiteTagline.trim()} · ` : ''}Verified X-ray lab certificates with worldwide tracking
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({page: 'category', slug: 'all'})}
              className="px-5 py-2 rounded-md text-xs font-bold bg-white text-[#1F1A16] hover:opacity-90 cursor-pointer shrink-0"
            >
              Browse Full Catalog
            </button>
          </div>
        </div>
      )}

      {/* Elementor Multi-Row / Multi-Column Footer Content */}
      {cfg.useElementorRows !== false && cfg.rows.length > 0 && (
        <div className="w-full">
          {cfg.rows.map((row: FooterRowConfig) => {
            const rBg = row.bgColor || 'transparent';
            const rText = row.textColor || textColor;
            const rLinks = row.linkColor || linkColor;
            const rPad = row.paddingY ?? cfg.paddingY ?? 36;
            const rGap = row.gapPx ?? 28;
            return (
              <div
                key={row.id}
                style={{
                  backgroundColor: rBg,
                  color: rText,
                  borderColor,
                  paddingTop: `${rPad}px`,
                  paddingBottom: `${rPad}px`,
                }}
                className={row.borderTop ? 'border-t' : ''}
              >
                <div
                  style={{gap: `${rGap}px`}}
                  className={`w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto grid ${gridClassForCols(
                    row.columnsCount,
                  )} ${preset.archetype.centeredBrand ? 'text-center md:text-left' : ''}`}
                >
                  {row.columns.slice(0, row.columnsCount).map((widgetsInCol, colIdx) => (
                    <div key={`${row.id}-col-${colIdx}`} className="space-y-5 min-w-0">
                      {widgetsInCol.map((w) => renderWidget(w, rLinks, rText))}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Utility & Legal Bar (Adapts across 100 Footer Styles) */}
      <div
        style={{borderColor}}
        className="border-t py-5 px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)]"
      >
        <div
          className={`w-full min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto flex flex-col ${
            preset.archetype.centeredBrand
              ? 'items-center text-center gap-3'
              : 'lg:flex-row items-start lg:items-center justify-between gap-4'
          }`}
        >
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium" style={{color: linkColor}}>
            <button type="button" onClick={() => onNavigate({page: 'home'})} className="hover:underline cursor-pointer">
              Collection
            </button>
            <button type="button" onClick={() => onNavigate({page: 'track'})} className="hover:underline cursor-pointer">
              Track Order
            </button>
            <button type="button" onClick={() => onNavigate({page: 'about'})} className="hover:underline cursor-pointer">
              About Us
            </button>
            <button type="button" onClick={() => onNavigate({page: 'contact'})} className="hover:underline cursor-pointer">
              Contact Us
            </button>
            <button type="button" onClick={() => onNavigate({page: 'policies'})} className="hover:underline cursor-pointer">
              Policies &amp; Terms
            </button>
            <button type="button" onClick={() => onNavigate({page: 'account', mode: 'customer'})} className="hover:underline cursor-pointer">
              {customerSignedIn ? 'My Account' : 'Sign In / Seller'}
            </button>
            <button type="button" onClick={() => onNavigate({page: 'admin'})} className="hover:underline cursor-pointer">
              Admin Portal
            </button>
          </div>

          <p className="text-xs opacity-75">
            {cfg.copyrightText || `© 2026 ${websiteName}. All rights reserved.`}
          </p>
        </div>
      </div>
    </footer>
  );
}
