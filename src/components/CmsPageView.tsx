import {ArrowLeft, Calendar, Film, FileText} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {CmsPostPage} from '../lib/storeTypes.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface CmsPageViewProps {
  slug: string;
  websiteName: string;
  onBackHome: () => void;
}

export function CmsPageView({slug, websiteName, onBackHome}: CmsPageViewProps) {
  const [page, setPage] = useState<CmsPostPage | null>(null);
  const [allPages, setAllPages] = useState<CmsPostPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      slug ? fetch(`/api/pages/${encodeURIComponent(slug)}`).then((r) => (r.ok ? r.json() : null)) : Promise.resolve(null),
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

  function renderVideoEmbed(videoUrl: string, title: string) {
    if (!videoUrl) return null;
    const ytMatch = videoUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if (ytMatch) {
      return (
        <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#E4D9C8] bg-black">
          <iframe
            src={`https://www.youtube.com/embed/${ytMatch[1]}`}
            title={title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }
    return (
      <video
        src={videoUrl}
        controls
        playsInline
        className="w-full rounded-xl border border-[#E4D9C8] max-h-[540px] bg-black"
      />
    );
  }

  return (
    <main className="w-full px-0 min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto min-[1501px]:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4D9C8] pb-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B5E52] hover:text-[#7A241D] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {websiteName}</span>
        </button>

        {allPages.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {allPages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPage(p)}
                className={`px-3 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                  page?.id === p.id
                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                    : 'bg-white text-[#1F1A16] border-[#E4D9C8] hover:border-[#9A6F26]'
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-12 text-center text-sm text-[#6B5E52]">
          Loading content...
        </div>
      ) : error || !page ? (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-12 text-center space-y-4">
          <FileText className="w-10 h-10 text-[#9A6F26] mx-auto" />
          <p className="font-display text-2xl font-semibold text-[#1F1A16]">
            {error || 'No published pages available'}
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#7A241D] rounded-md cursor-pointer"
          >
            Return Home
          </button>
        </div>
      ) : (
        <article className="bg-white border border-[#E4D9C8] rounded-2xl overflow-hidden shadow-xs">
          {page.featuredImageUrl && (
            <div className="w-full h-72 sm:h-96 bg-[#F3ECE1] overflow-hidden">
              <ResilientImage
                src={page.featuredImageUrl}
                alt={page.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-6 sm:p-10 lg:p-12 space-y-6">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B5E52]">
              <span className="uppercase tracking-wider font-semibold text-[#9A6F26]">
                {page.type === 'post' ? 'Sacred Journal Post' : 'Store Page'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(page.updatedAt || page.createdAt).toLocaleDateString('en-IN')}
              </span>
              {page.appSyncEnabled && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#2E6F40] font-semibold">Mobile App Sync Ready</span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#1F1A16] leading-tight">
              {page.title}
            </h1>

            {page.excerpt && (
              <p className="text-base sm:text-lg text-[#4A3F35] font-medium leading-relaxed border-l-4 border-[#B58938] pl-4">
                {page.excerpt}
              </p>
            )}

            {page.videoUrl && (
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#7A241D]">
                  <Film className="w-4 h-4" />
                  Featured Video
                </p>
                {renderVideoEmbed(page.videoUrl, page.title)}
              </div>
            )}

            {page.content && (
              <div className="prose max-w-none text-sm sm:text-base text-[#3A3027] leading-relaxed whitespace-pre-line">
                {page.content}
              </div>
            )}

            {Array.isArray(page.blocks) && page.blocks.length > 0 && (
              <div className="space-y-6 pt-4 border-t border-[#F3ECE1]">
                {page.blocks.map((block) => (
                  <div key={block.id} className="space-y-2">
                    {block.heading && (
                      <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                        {block.heading}
                      </h2>
                    )}
                    {block.type === 'text' && block.text && (
                      <p className="text-sm sm:text-base text-[#4A3F35] leading-relaxed whitespace-pre-line">
                        {block.text}
                      </p>
                    )}
                    {block.type === 'image' && block.mediaUrl && (
                      <figure className="space-y-1.5">
                        <div className="rounded-xl overflow-hidden border border-[#E4D9C8] bg-[#F3ECE1]">
                          <ResilientImage
                            src={block.mediaUrl}
                            alt={block.caption || block.heading || page.title}
                            className="w-full max-h-[520px] object-cover"
                          />
                        </div>
                        {block.caption && (
                          <figcaption className="text-xs text-[#6B5E52] italic">
                            {block.caption}
                          </figcaption>
                        )}
                      </figure>
                    )}
                    {block.type === 'video' && block.mediaUrl && (
                      <div className="space-y-1.5">
                        {renderVideoEmbed(block.mediaUrl, block.heading || page.title)}
                        {block.caption && (
                          <p className="text-xs text-[#6B5E52] italic">{block.caption}</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </article>
      )}
    </main>
  );
}
