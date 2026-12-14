import {ArrowLeft, BookOpen, Calendar, FileText, Film} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {getPagePostStylePreset} from '../lib/contactAndPagePresets100.ts';
import type {CmsPostPage, CurrencyCode, Product} from '../lib/storeTypes.ts';
import {ResilientImage} from './ResilientImage.tsx';
import {
  ElementorSectionRenderer,
  InteractiveVideoEmbed,
  parseAndRenderShortcodes,
} from './RichContentAndElementor.tsx';
import {SacredShowcaseHeader} from './SacredArt.tsx';

interface CmsPageViewProps {
  slug: string;
  websiteName: string;
  defaultPageStyleId?: number;
  defaultPostStyleId?: number;
  products?: Product[];
  currency?: CurrencyCode;
  rates?: Record<CurrencyCode, number>;
  onSelectProduct?: (slug: string) => void;
  onSelectCategory?: (slug: string) => void;
  onBackHome: () => void;
}

export function CmsPageView({
  slug,
  websiteName,
  defaultPageStyleId = 1,
  defaultPostStyleId = 2,
  products = [],
  currency = 'INR',
  rates = {INR: 1, USD: 0.0118, EUR: 0.0111, GBP: 0.0093},
  onSelectProduct = () => {},
  onSelectCategory = () => {},
  onBackHome,
}: CmsPageViewProps) {
  const [page, setPage] = useState<CmsPostPage | null>(null);
  const [allPages, setAllPages] = useState<CmsPostPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      slug
        ? fetch(`/api/pages/${encodeURIComponent(slug)}`).then((r) => (r.ok ? r.json() : null))
        : Promise.resolve(null),
      fetch('/api/pages').then((r) => (r.ok ? r.json() : {pages: []})),
    ])
      .then(([singleData, listData]) => {
        if (!active) return;
        const single = (singleData as {page?: CmsPostPage} | null)?.page || null;
        const list = ((listData as {pages?: CmsPostPage[]})?.pages || []) as CmsPostPage[];
        setAllPages(list);
        if (single) {
          setPage(single);
        } else if (list.length > 0 && (!slug || slug === 'journal')) {
          setPage(list[0]);
        } else {
          setError('The requested page or journal post was not found.');
        }
      })
      .catch(() => {
        if (active) setError('Could not load CMS page content.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const resolvedStyleId =
    page?.stylePresetId ||
    (page?.type === 'post' ? defaultPostStyleId : defaultPageStyleId) ||
    1;
  const stylePreset = useMemo(
    () => getPagePostStylePreset(resolvedStyleId),
    [resolvedStyleId],
  );
  const pal = stylePreset.palette;
  const archKey = stylePreset.archetype.key;

  const isMinimalProse = archKey === 'minimal_prose_focus';
  const isFramedHeritage = archKey === 'framed_sanctum_scroll';
  const isStickyRail = archKey === 'sticky_toc_rail';
  const isFullBleedHero = archKey === 'full_bleed_hero';
  const isSplitMedia = archKey === 'split_title_media';
  const isJournalMasthead = archKey === 'journal_masthead';
  const isCompactDoc = archKey === 'compact_knowledge_doc';

  const articleBodyNode = page && (
    <div className="space-y-6">
      {!isFullBleedHero && !isSplitMedia && (
        <div
          style={{color: pal.muted}}
          className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs"
        >
          <span style={{color: pal.accent}} className="uppercase tracking-wider font-semibold">
            {page.type === 'post' ? 'Journal Post' : 'Store Page'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(page.updatedAt || page.createdAt).toLocaleDateString('en-IN')}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular opacity-80">{stylePreset.code}</span>
          {page.appSyncEnabled && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#2E6F40] font-semibold">App Sync Ready</span>
            </>
          )}
        </div>
      )}

      {!isFullBleedHero && !isSplitMedia && (
        <SacredShowcaseHeader
          eyebrow={page.type === 'post' ? 'Editorial Journal' : websiteName}
          title={page.title}
          subtitle={page.excerpt || undefined}
          showSideIcons={page.showSideIcons !== false}
          leftIconKey={page.leftIconKey || 'default_ornament'}
          rightIconKey={page.rightIconKey || 'default_ornament'}
          leftIconUrl={page.leftIconUrl}
          rightIconUrl={page.rightIconUrl}
        />
      )}

      {isCompactDoc && Array.isArray(page.blocks) && page.blocks.some((b) => b.heading) && (
        <div
          style={{backgroundColor: pal.bg, borderColor: pal.border}}
          className="border rounded-lg p-4 space-y-2"
        >
          <p style={{color: pal.accent}} className="text-[11px] font-bold uppercase tracking-wider">
            Section Highlights
          </p>
          <div className="flex flex-wrap gap-3 text-xs">
            {page.blocks
              .filter((b) => b.heading)
              .map((b, i) => (
                <span key={b.id} style={{color: pal.text}} className="font-medium">
                  {i + 1}. {b.heading}
                </span>
              ))}
          </div>
        </div>
      )}

      {page.videoUrl && (
        <div className="space-y-2">
          <p
            style={{color: pal.accent}}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
          >
            <Film className="w-4 h-4" />
            <span>Featured Video</span>
          </p>
          <InteractiveVideoEmbed url={page.videoUrl} title={page.title} />
        </div>
      )}

      {page.content && (
        <div
          style={{color: pal.text}}
          className={`prose max-w-none leading-relaxed ${
            archKey === 'magazine_columns'
              ? 'text-base sm:text-lg first-letter:text-4xl first-letter:font-display first-letter:font-bold first-letter:mr-1.5 first-letter:float-left'
              : 'text-sm sm:text-base'
          }`}
        >
          {parseAndRenderShortcodes(page.content, {onNavigateCategory: onSelectCategory})}
        </div>
      )}

      {Array.isArray(page.elementorSections) && page.elementorSections.length > 0 && (
        <div style={{borderColor: pal.border}} className="pt-4 border-t">
          <ElementorSectionRenderer
            sections={page.elementorSections}
            products={products}
            currency={currency}
            rates={rates}
            onSelectProduct={onSelectProduct}
            onSelectCategory={onSelectCategory}
          />
        </div>
      )}

      {Array.isArray(page.blocks) && page.blocks.length > 0 && (
        <div
          style={{borderColor: pal.border}}
          className={`pt-4 border-t ${
            archKey === 'magazine_columns'
              ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
              : 'space-y-6'
          }`}
        >
          {page.blocks.map((block) => (
            <div key={block.id} className="space-y-2">
              {block.heading && (
                <h2 style={{color: pal.text}} className="font-display text-2xl font-semibold">
                  {block.heading}
                </h2>
              )}
              {block.type === 'text' && block.text && (
                <div style={{color: pal.muted}} className="text-sm sm:text-base leading-relaxed">
                  {parseAndRenderShortcodes(block.text, {onNavigateCategory: onSelectCategory})}
                </div>
              )}
              {block.type === 'image' && block.mediaUrl && (
                <figure className="space-y-1.5">
                  <div
                    style={{backgroundColor: pal.bg, borderColor: pal.border}}
                    className="store-fit-frame rounded-xl overflow-hidden border p-2"
                  >
                    <ResilientImage
                      src={block.mediaUrl}
                      alt={block.caption || block.heading || page.title}
                      className="w-full max-h-[520px] object-contain mx-auto"
                    />
                  </div>
                  {block.caption && (
                    <figcaption style={{color: pal.muted}} className="text-xs italic">
                      {block.caption}
                    </figcaption>
                  )}
                </figure>
              )}
              {block.type === 'video' && block.mediaUrl && (
                <div className="space-y-1.5">
                  <InteractiveVideoEmbed
                    url={block.mediaUrl}
                    title={block.heading || page.title}
                  />
                  {block.caption && (
                    <p style={{color: pal.muted}} className="text-xs italic">
                      {block.caption}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <section
      style={{backgroundColor: pal.bg, color: pal.text}}
      className="w-full py-10 transition-colors"
    >
      <main
        className={`w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto space-y-8 ${
          isMinimalProse ? 'max-w-4xl mx-auto' : ''
        }`}
      >
        <div
          style={{borderColor: pal.border}}
          className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"
        >
          <button
            type="button"
            onClick={onBackHome}
            style={{color: pal.accent}}
            className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {websiteName}</span>
          </button>

          {allPages.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {allPages.map((p) => {
                const active = page?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPage(p)}
                    style={
                      active
                        ? {backgroundColor: pal.accent, color: pal.accentText, borderColor: pal.accent}
                        : {backgroundColor: pal.surface, color: pal.text, borderColor: pal.border}
                    }
                    className="px-3 py-1.5 text-xs font-semibold rounded border cursor-pointer transition-colors"
                  >
                    {p.title}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {loading ? (
          <div
            style={{backgroundColor: pal.surface, borderColor: pal.border, color: pal.muted}}
            className="border rounded-xl p-12 text-center text-sm"
          >
            Loading content...
          </div>
        ) : error || !page ? (
          <div
            style={{backgroundColor: pal.surface, borderColor: pal.border}}
            className="border rounded-xl p-12 text-center space-y-4"
          >
            <FileText className="w-10 h-10 mx-auto" style={{color: pal.accent}} />
            <p className="font-display text-2xl font-semibold">
              {error || 'No published pages available'}
            </p>
            <button
              type="button"
              onClick={onBackHome}
              style={{backgroundColor: pal.accent, color: pal.accentText}}
              className="px-5 py-2.5 rounded text-xs font-semibold cursor-pointer"
            >
              Return Home
            </button>
          </div>
        ) : (
          <article
            style={{
              backgroundColor: pal.surface,
              borderColor: isFramedHeritage ? pal.accent : pal.border,
              color: pal.text,
            }}
            className={`border rounded-2xl overflow-hidden shadow-xs ${
              isFramedHeritage ? 'border-2 ring-4 ring-inset ring-current/5' : ''
            }`}
          >
            {isJournalMasthead && (
              <div
                style={{backgroundColor: pal.bg, borderColor: pal.border}}
                className="px-6 py-3 border-b flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <span style={{color: pal.accent}} className="font-bold uppercase tracking-[0.16em]">
                  {websiteName} · {page.type === 'post' ? 'Journal Edition' : 'Feature Page'}
                </span>
                <span style={{color: pal.muted}} className="font-mono-tabular">
                  {new Date(page.updatedAt || page.createdAt).toLocaleDateString('en-IN')} ·{' '}
                  {stylePreset.name}
                </span>
              </div>
            )}

            {/* Featured Media Variants */}
            {isFullBleedHero ? (
              <div className="relative w-full min-h-[260px] sm:min-h-[340px] bg-[#1F1A16] flex items-end">
                {page.featuredImageUrl && (
                  <ResilientImage
                    src={page.featuredImageUrl}
                    alt={page.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                )}
                <div className="relative z-10 w-full p-6 sm:p-10 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E8C67A]">
                    {page.type === 'post' ? 'Journal Feature' : websiteName} ·{' '}
                    {new Date(page.updatedAt || page.createdAt).toLocaleDateString('en-IN')}
                  </p>
                  <h1 className="font-display text-3xl sm:text-5xl font-semibold">{page.title}</h1>
                  {page.excerpt && (
                    <p className="text-sm text-white/85 max-w-2xl leading-relaxed">
                      {page.excerpt}
                    </p>
                  )}
                </div>
              </div>
            ) : isSplitMedia ? (
              <div
                style={{borderColor: pal.border}}
                className="grid grid-cols-1 lg:grid-cols-12 border-b items-center"
              >
                <div className="lg:col-span-6 p-6 sm:p-10 space-y-3">
                  <p style={{color: pal.accent}} className="text-xs font-bold uppercase tracking-wider">
                    {page.type === 'post' ? 'Journal Post' : websiteName} ·{' '}
                    {new Date(page.updatedAt || page.createdAt).toLocaleDateString('en-IN')}
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold">{page.title}</h1>
                  {page.excerpt && (
                    <p style={{color: pal.muted}} className="text-sm leading-relaxed">
                      {page.excerpt}
                    </p>
                  )}
                </div>
                {page.featuredImageUrl && (
                  <div className="store-fit-frame lg:col-span-6 h-64 sm:h-80 lg:h-full p-2 overflow-hidden">
                    <ResilientImage
                      src={page.featuredImageUrl}
                      alt={page.title}
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
              </div>
            ) : (
              page.featuredImageUrl && (
                <div
                  style={{backgroundColor: pal.bg}}
                  className={`store-fit-frame w-full p-2 overflow-hidden ${isMinimalProse ? 'h-56 sm:h-72' : 'h-64 sm:h-96'}`}
                >
                  <ResilientImage
                    src={page.featuredImageUrl}
                    alt={page.title}
                    className="w-full h-full object-contain"
                  />
                </div>
              )
            )}

            <div className={`p-5 sm:p-10 ${isMinimalProse ? 'max-w-3xl mx-auto' : 'lg:p-12'}`}>
              {isStickyRail ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <aside
                    style={{backgroundColor: pal.bg, borderColor: pal.border}}
                    className="lg:col-span-4 border rounded-xl p-5 space-y-4 lg:sticky lg:top-24"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                      <BookOpen className="w-4 h-4" style={{color: pal.accent}} />
                      <span>Pages &amp; Journal Index</span>
                    </div>
                    <div className="space-y-1.5">
                      {allPages.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPage(p)}
                          style={{
                            color: page.id === p.id ? pal.accent : pal.text,
                          }}
                          className={`w-full text-left text-xs py-1.5 px-2 rounded cursor-pointer ${
                            page.id === p.id ? 'font-bold bg-black/5' : 'hover:bg-black/5'
                          }`}
                        >
                          {p.title}
                        </button>
                      ))}
                    </div>
                  </aside>
                  <div className="lg:col-span-8">{articleBodyNode}</div>
                </div>
              ) : (
                articleBodyNode
              )}
            </div>
          </article>
        )}
      </main>
    </section>
  );
}
