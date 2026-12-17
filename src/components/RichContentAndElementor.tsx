import {
  ArrowRight,
  CheckCircle2,
  Film,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useMemo, useRef, useState, type ReactNode} from 'react';
import {
  formatCurrency,
  type CurrencyCode,
  type ElementorSection,
  type ElementorWidget,
  type MenuIconKey,
  type Product,
} from '../lib/storeTypes.ts';
import {
  applyCustomShortcodesToText,
  getRuntimeCustomShortcodes,
} from '../lib/shortcodesCatalog.ts';
import {ResilientImage} from './ResilientImage.tsx';
import {MenuIconGraphic, SACRED_ICON_OPTIONS} from './SacredArt.tsx';

const ALLOWED_ICON_KEYS = new Set<string>(SACRED_ICON_OPTIONS.map((i) => i.key));

export function isSafeMediaUrl(raw?: string): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractYouTubeId(raw: string): string | null {
  const s = raw.trim();
  if (/^[A-Za-z0-9_-]{8,15}$/.test(s)) return s;
  const match = s.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  return match ? match[1] : null;
}

export function extractVimeoId(raw: string): string | null {
  const s = raw.trim();
  if (/^\d{6,14}$/.test(s)) return s;
  const match = s.match(/(?:player\.)?vimeo\.com\/(?:video\/)?(\d{6,14})/);
  return match ? match[1] : null;
}

interface InteractiveVideoEmbedProps {
  url: string;
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
  controls?: boolean;
  title?: string;
}

export function InteractiveVideoEmbed({
  url,
  autoplay = false,
  muted = false,
  loop = false,
  controls = true,
  title = 'Storefront Video',
}: InteractiveVideoEmbedProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(autoplay);
  const [isMuted, setIsMuted] = useState(muted || autoplay);

  if (!isSafeMediaUrl(url)) {
    return (
      <div className="p-4 rounded-xl border border-[#E4D9C8] bg-[#FAF7F2] text-xs text-[#6B5E52]">
        Video URL is empty or uses an unsupported protocol. Please use https:// or an uploaded MP4.
      </div>
    );
  }

  const ytId = extractYouTubeId(url);
  const vimeoId = ytId ? null : extractVimeoId(url);

  function sendPlayerCommand(cmd: 'play' | 'pause' | 'toggleMute' | 'restart') {
    if (ytId && iframeRef.current?.contentWindow) {
      const target = iframeRef.current.contentWindow;
      const sendYt = (func: string, args: unknown[] = []) => {
        target.postMessage(JSON.stringify({event: 'command', func, args}), '*');
      };
      if (cmd === 'play') {
        sendYt('playVideo');
        setIsPlaying(true);
      } else if (cmd === 'pause') {
        sendYt('pauseVideo');
        setIsPlaying(false);
      } else if (cmd === 'restart') {
        sendYt('seekTo', [0, true]);
        sendYt('playVideo');
        setIsPlaying(true);
      } else if (cmd === 'toggleMute') {
        sendYt(isMuted ? 'unMute' : 'mute');
        setIsMuted((m) => !m);
      }
      return;
    }

    if (vimeoId && iframeRef.current?.contentWindow) {
      const target = iframeRef.current.contentWindow;
      const sendVimeo = (method: string, value?: unknown) => {
        target.postMessage(JSON.stringify({method, value}), '*');
      };
      if (cmd === 'play') {
        sendVimeo('play');
        setIsPlaying(true);
      } else if (cmd === 'pause') {
        sendVimeo('pause');
        setIsPlaying(false);
      } else if (cmd === 'restart') {
        sendVimeo('setCurrentTime', 0);
        sendVimeo('play');
        setIsPlaying(true);
      } else if (cmd === 'toggleMute') {
        sendVimeo('setVolume', isMuted ? 1 : 0);
        setIsMuted((m) => !m);
      }
      return;
    }

    const vid = videoRef.current;
    if (!vid) return;
    if (cmd === 'play') {
      void vid.play().catch(() => {});
      setIsPlaying(true);
    } else if (cmd === 'pause') {
      vid.pause();
      setIsPlaying(false);
    } else if (cmd === 'restart') {
      vid.currentTime = 0;
      void vid.play().catch(() => {});
      setIsPlaying(true);
    } else if (cmd === 'toggleMute') {
      vid.muted = !vid.muted;
      setIsMuted(vid.muted);
    }
  }

  const effectiveAutoplay = autoplay ? 1 : 0;
  const effectiveMuted = autoplay || muted ? 1 : 0;
  const effectiveLoop = loop ? 1 : 0;
  const effectiveControls = controls ? 1 : 0;

  return (
    <div className="rounded-xl overflow-hidden border border-[#E4D9C8] bg-[#16120F] shadow-xs">
      <div className="aspect-video w-full bg-black relative">
        {ytId ? (
          <iframe
            ref={iframeRef}
            src={`https://www.youtube-nocookie.com/embed/${ytId}?enablejsapi=1&autoplay=${effectiveAutoplay}&mute=${effectiveMuted}&loop=${effectiveLoop}${loop ? `&playlist=${ytId}` : ''}&controls=${effectiveControls}&rel=0`}
            title={title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : vimeoId ? (
          <iframe
            ref={iframeRef}
            src={`https://player.vimeo.com/video/${vimeoId}?api=1&autoplay=${effectiveAutoplay}&muted=${effectiveMuted}&loop=${effectiveLoop}&controls=${effectiveControls}`}
            title={title}
            className="w-full h-full"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            ref={videoRef}
            src={url}
            autoPlay={autoplay}
            muted={autoplay || muted}
            loop={loop}
            controls={controls}
            playsInline
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            className="w-full h-full object-contain bg-black"
          />
        )}
      </div>

      <div className="px-3 py-2 bg-[#1F1A16] text-[#FAF7F2] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Film className="w-3.5 h-3.5 text-[#E8C67A] shrink-0" />
          <span className="truncate font-medium text-[#E4D9C8]">{title}</span>
          {autoplay && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#2D251F] text-[#E8C67A] font-semibold">
              Autoplay
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => sendPlayerCommand(isPlaying ? 'pause' : 'play')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#7A241D] hover:bg-[#621B15] text-white font-semibold cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => sendPlayerCommand('toggleMute')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#2D251F] hover:bg-[#3A3027] text-[#E4D9C8] cursor-pointer"
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isMuted ? 'Muted' : 'Sound'}</span>
          </button>
          <button
            type="button"
            onClick={() => sendPlayerCommand('restart')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#2D251F] hover:bg-[#3A3027] text-[#E4D9C8] cursor-pointer"
            aria-label="Restart video"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

function parseShortcodeAttrs(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    attrs[match[1].toLowerCase()] = (match[2] ?? match[3] ?? match[4] ?? '').trim();
  }
  return attrs;
}

function parseBoolAttr(val: string | undefined, defaultVal: boolean): boolean {
  if (!val) return defaultVal;
  const v = val.toLowerCase();
  if (v === 'true' || v === '1' || v === 'yes') return true;
  if (v === 'false' || v === '0' || v === 'no') return false;
  return defaultVal;
}

const SHORTCODE_REGEX = /\[(video|youtube|vimeo|icon|cta)\b([^\]]*)\]/gi;

export function parseAndRenderShortcodes(
  rawText: string,
  options?: {
    onNavigateCategory?: (slug: string) => void;
    textClassName?: string;
  },
): ReactNode {
  if (!rawText) return null;
  const customShortcodes = getRuntimeCustomShortcodes();
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  SHORTCODE_REGEX.lastIndex = 0;
  let keyCounter = 0;

  while ((match = SHORTCODE_REGEX.exec(rawText)) !== null) {
    if (match.index > lastIndex) {
      const slice = applyCustomShortcodesToText(
        rawText.slice(lastIndex, match.index),
        customShortcodes,
      );
      nodes.push(
        <span key={`txt-${keyCounter++}`} className={options?.textClassName}>
          {slice}
        </span>,
      );
    }
    const tag = match[1].toLowerCase();
    const attrs = parseShortcodeAttrs(match[2] || '');

    if (tag === 'video' || tag === 'youtube' || tag === 'vimeo') {
      let videoUrl = attrs.url || attrs.src || '';
      if (!videoUrl && tag === 'youtube' && attrs.id) {
        videoUrl = `https://www.youtube.com/watch?v=${attrs.id}`;
      } else if (!videoUrl && tag === 'vimeo' && attrs.id) {
        videoUrl = `https://vimeo.com/${attrs.id}`;
      }
      nodes.push(
        <div key={`vid-${keyCounter++}`} className="my-4 w-full">
          <InteractiveVideoEmbed
            url={videoUrl}
            autoplay={parseBoolAttr(attrs.autoplay, false)}
            controls={parseBoolAttr(attrs.controls, true)}
            muted={parseBoolAttr(attrs.muted, false)}
            loop={parseBoolAttr(attrs.loop, false)}
            title={attrs.title || `${tag.toUpperCase()} Video`}
          />
        </div>,
      );
    } else if (tag === 'icon') {
      const requestedKey = (attrs.key || 'sparkles') as MenuIconKey;
      const safeKey = ALLOWED_ICON_KEYS.has(requestedKey) ? requestedKey : 'sparkles';
      nodes.push(
        <span
          key={`ico-${keyCounter++}`}
          className="inline-flex items-center justify-center align-middle mx-1 px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D9C8]"
        >
          <MenuIconGraphic iconKey={safeKey} className="w-4 h-4" />
        </span>,
      );
    } else if (tag === 'cta') {
      const label = attrs.label || 'Explore Offerings';
      const url = attrs.url || '#';
      const isCategory = url.startsWith('/category/');
      if (isCategory && options?.onNavigateCategory) {
        const slug = url.replace('/category/', '');
        nodes.push(
          <button
            key={`cta-${keyCounter++}`}
            type="button"
            onClick={() => options.onNavigateCategory?.(slug)}
            className="inline-flex items-center gap-1.5 mx-1 px-4 py-2 rounded-md bg-[#7A241D] hover:bg-[#621B15] text-white text-xs font-semibold cursor-pointer"
          >
            <span>{label}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>,
        );
      } else if (isSafeMediaUrl(url)) {
        nodes.push(
          <a
            key={`cta-${keyCounter++}`}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mx-1 px-4 py-2 rounded-md bg-[#7A241D] hover:bg-[#621B15] text-white text-xs font-semibold"
          >
            <span>{label}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>,
        );
      }
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < rawText.length) {
    nodes.push(
      <span key={`txt-${keyCounter++}`} className={options?.textClassName}>
        {applyCustomShortcodesToText(rawText.slice(lastIndex), customShortcodes)}
      </span>,
    );
  }

  return <div className="whitespace-pre-line">{nodes}</div>;
}

interface ElementorSectionRendererProps {
  sections: ElementorSection[];
  products: Product[];
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onSelectProduct: (slug: string) => void;
  onSelectCategory: (slug: string) => void;
}

export function ElementorSectionRenderer({
  sections,
  products,
  currency,
  rates,
  onSelectProduct,
  onSelectCategory,
}: ElementorSectionRendererProps) {
  const safeSections = useMemo(() => (Array.isArray(sections) ? sections : []), [sections]);
  if (safeSections.length === 0) return null;

  function renderWidget(widget: ElementorWidget) {
    const alignClass =
      widget.align === 'center'
        ? 'text-center items-center justify-center'
        : widget.align === 'right'
          ? 'text-right items-end justify-end'
          : 'text-left items-start justify-start';

    const styleObj = {
      color: widget.textColor || undefined,
      backgroundColor: widget.bgColor || undefined,
      padding: typeof widget.paddingPx === 'number' ? `${widget.paddingPx}px` : undefined,
      borderRadius: typeof widget.borderRadiusPx === 'number' ? `${widget.borderRadiusPx}px` : undefined,
      fontSize: typeof widget.fontSizePx === 'number' ? `${widget.fontSizePx}px` : undefined,
    };

    const showLeft =
      widget.showSideIcons !== false && widget.iconKey && widget.iconKey !== 'none';
    const showRight =
      widget.showSideIcons !== false && widget.rightIconKey && widget.rightIconKey !== 'none';

    switch (widget.type) {
      case 'heading': {
        const Tag = widget.tag === 'h1' || widget.tag === 'h3' || widget.tag === 'p' ? widget.tag : 'h2';
        return (
          <div key={widget.id} style={styleObj} className={`flex flex-col ${alignClass}`}>
            <Tag
              className="font-display font-semibold leading-tight inline-flex flex-wrap items-center gap-2.5"
              style={{
                color: widget.textColor || undefined,
                fontSize: widget.fontSizePx ? `${widget.fontSizePx}px` : undefined,
              }}
            >
              {showLeft && <MenuIconGraphic iconKey={widget.iconKey} className="w-6 h-6" />}
              <span>{widget.title || 'Section Heading'}</span>
              {showRight && <MenuIconGraphic iconKey={widget.rightIconKey} className="w-6 h-6" />}
            </Tag>
          </div>
        );
      }

      case 'text':
        return (
          <div
            key={widget.id}
            style={styleObj}
            className={`leading-relaxed ${widget.align === 'center' ? 'text-center' : widget.align === 'right' ? 'text-right' : 'text-left'}`}
          >
            {(showLeft || showRight) && (
              <div className="inline-flex items-center gap-2 mb-2">
                {showLeft && <MenuIconGraphic iconKey={widget.iconKey} className="w-5 h-5" />}
                {showRight && <MenuIconGraphic iconKey={widget.rightIconKey} className="w-5 h-5" />}
              </div>
            )}
            {parseAndRenderShortcodes(widget.text || '', {
              onNavigateCategory: onSelectCategory,
            })}
          </div>
        );

      case 'image':
        if (!widget.imageUrl) return null;
        return (
          <div key={widget.id} style={{padding: styleObj.padding}}>
            <div
              className="overflow-hidden border border-[#E4D9C8] bg-[#F3ECE1]"
              style={{borderRadius: styleObj.borderRadius || '12px'}}
            >
              <ResilientImage
                src={widget.imageUrl}
                alt={widget.title || 'Visual section image'}
                className="w-full h-auto max-h-[520px] object-contain mx-auto"
              />
            </div>
          </div>
        );

      case 'video':
        return (
          <div key={widget.id} style={{padding: styleObj.padding}}>
            <InteractiveVideoEmbed
              url={widget.videoUrl || ''}
              autoplay={Boolean(widget.videoAutoplay)}
              muted={Boolean(widget.videoMuted)}
              loop={Boolean(widget.videoLoop)}
              controls={widget.videoControls !== false}
              title={widget.title || 'Sanctum Video'}
            />
          </div>
        );

      case 'button':
        return (
          <div key={widget.id} className={`flex ${alignClass}`} style={{padding: styleObj.padding}}>
            <button
              type="button"
              onClick={() => {
                if (widget.buttonHref && isSafeMediaUrl(widget.buttonHref)) {
                  window.location.href = widget.buttonHref;
                } else {
                  onSelectCategory(widget.buttonCategorySlug || 'all');
                }
              }}
              style={{
                backgroundColor: widget.bgColor || 'var(--store-btn-bg, var(--theme-accent, #7A241D))',
                color: widget.textColor || 'var(--store-btn-fg, #FAF7F2)',
                borderRadius: styleObj.borderRadius || '8px',
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
            >
              {showLeft && <MenuIconGraphic iconKey={widget.iconKey} className="w-4 h-4" />}
              <span>{widget.buttonLabel || 'Explore Collection'}</span>
              {showRight ? (
                <MenuIconGraphic iconKey={widget.rightIconKey} className="w-4 h-4" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
            </button>
          </div>
        );

      case 'product_grid': {
        const slug = (widget.categorySlug || 'all').toLowerCase();
        const list = products
          .filter((p) => p.status === 'published')
          .filter(
            (p) =>
              slug === 'all' ||
              p.category.toLowerCase().includes(slug) ||
              p.category.toLowerCase().replace(/\s+/g, '-') === slug,
          )
          .slice(0, widget.maxProducts || 3);

        return (
          <div key={widget.id} style={{padding: styleObj.padding}} className="space-y-4">
            {widget.title && (
              <h3 className="font-display text-2xl font-semibold">{widget.title}</h3>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {list.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProduct(p.slug)}
                  style={{
                    backgroundColor: 'var(--theme-surface-bg, #FAF7F2)',
                    borderColor: 'var(--theme-border-color, #E4D9C8)',
                  }}
                  className="group text-left border hover:border-[#B58938] rounded-xl overflow-hidden flex flex-col transition-all cursor-pointer"
                >
                  <div className="store-fit-frame aspect-[4/3] w-full bg-[#F3ECE1] overflow-hidden">
                    <ResilientImage
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="p-3.5 space-y-1.5 flex-1 flex flex-col">
                    <p className="store-product-title font-display text-base font-semibold line-clamp-1">
                      {p.name}
                    </p>
                    {p.shortDescription && (
                      <p className="store-product-excerpt text-xs line-clamp-4 leading-relaxed flex-1">
                        {p.shortDescription}
                      </p>
                    )}
                    <p className="store-product-price text-xs font-bold tabular-nums pt-1">
                      {formatCurrency(p.salePrice, currency, rates)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      }

      case 'feature_list': {
        const lines = (widget.text || '')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        return (
          <div
            key={widget.id}
            style={styleObj}
            className="border border-[#E4D9C8] rounded-xl space-y-2.5"
          >
            {widget.title && (
              <h4 className="font-display text-lg font-semibold flex items-center gap-2">
                {widget.iconKey && widget.iconKey !== 'none' && (
                  <MenuIconGraphic iconKey={widget.iconKey} className="w-5 h-5" />
                )}
                <span>{widget.title}</span>
              </h4>
            )}
            <ul className="space-y-2 text-sm">
              {lines.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  {widget.iconKey && widget.iconKey !== 'none' ? (
                    <MenuIconGraphic iconKey={widget.iconKey} className="w-4 h-4 mt-0.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#2E6F40] mt-0.5 shrink-0" />
                  )}
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      }

      case 'shortcode':
        return (
          <div key={widget.id} style={styleObj}>
            {parseAndRenderShortcodes(widget.shortcodeText || '', {
              onNavigateCategory: onSelectCategory,
            })}
          </div>
        );

      case 'divider':
        return (
          <div key={widget.id} style={{paddingTop: styleObj.padding, paddingBottom: styleObj.padding}}>
            <hr
              className="border-t"
              style={{borderColor: widget.bgColor || '#E4D9C8'}}
            />
          </div>
        );

      case 'spacer':
        return (
          <div
            key={widget.id}
            style={{height: `${widget.heightPx || 24}px`}}
            aria-hidden="true"
          />
        );

      default:
        return null;
    }
  }

  return (
    <div className="space-y-6">
      {safeSections.map((sec) => {
        const colGridClassMap: Record<number, string> = {
          1: 'grid-cols-1',
          2: 'grid-cols-1 md:grid-cols-2',
          3: 'grid-cols-1 md:grid-cols-3',
          4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
          5: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5',
          6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
          7: 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7',
          8: 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-8',
        };
        const colGridClass = colGridClassMap[Number(sec.columns || 1)] || 'grid-cols-1';

        return (
          <section
            key={sec.id}
            style={{
              backgroundColor: sec.bgColor || 'transparent',
              color: sec.textColor || undefined,
              paddingTop: typeof sec.paddingY === 'number' ? `${sec.paddingY}px` : '24px',
              paddingBottom: typeof sec.paddingY === 'number' ? `${sec.paddingY}px` : '24px',
            }}
            className="w-full"
          >
            <div
              className={
                sec.fullWidth
                  ? 'w-full px-0'
                  : 'w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto'
              }
            >
              <div className={`grid ${colGridClass} gap-6 items-start`}>
                {(sec.widgetColumns || []).map((colWidgets, cIdx) => (
                  <div key={`${sec.id}-col-${cIdx}`} className="space-y-4 min-w-0">
                    {colWidgets.map((w) => renderWidget(w))}
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
