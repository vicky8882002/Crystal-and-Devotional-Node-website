import {Award, ShieldCheck, Sparkles} from 'lucide-react';
import type {HomepageContent} from '../lib/storeTypes.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface AboutUsPageProps {
  websiteName?: string;
  storyBanner: HomepageContent['storyBanner'];
  onBrowseCatalog: () => void;
}

export function AboutUsPage({
  websiteName = 'Advitya Sanatani Store',
  storyBanner,
  onBrowseCatalog,
}: AboutUsPageProps) {
  return (
    <main className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-12 space-y-14">
      <div
        style={{
          backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
          borderColor: 'var(--theme-border-color, #E4D9C8)',
        }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch border md:border-x-0 md:border-y min-[1501px]:border rounded-xl md:rounded-none min-[1501px]:rounded-xl overflow-hidden"
      >
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center">
          <p
            style={{color: 'var(--theme-story-eyebrow, #9A6F26)'}}
            className="text-xs font-semibold tracking-[0.14em] uppercase mb-2"
          >
            {websiteName} · {storyBanner.eyebrow}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-tight mb-5 [text-wrap:balance]">
            {storyBanner.title}
          </h1>
          <p className="text-base leading-relaxed mb-4">{storyBanner.body}</p>
          <p
            style={{color: 'var(--theme-muted-color, #6B5E52)'}}
            className="text-sm leading-relaxed mb-6"
          >
            {storyBanner.secondaryBody}
          </p>
          <div>
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="store-btn-primary px-6 py-3 text-sm cursor-pointer"
            >
              Explore Our Offerings
            </button>
          </div>
        </div>
        <div className="lg:col-span-6 relative min-h-[300px]">
          <ResilientImage
            src={storyBanner.imageUrl}
            alt={storyBanner.title}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-6">
          <Award className="w-6 h-6 text-[#9A6F26] mb-3" />
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16] mb-2">
            Lost-Wax Brass Lineage
          </h2>
          <p className="text-sm text-[#6B5E52] leading-relaxed">
            Our brass idols are cast by traditional sthapati families in Kumbakonam and Moradabad
            using authentic bell-metal and solid brass alloys.
          </p>
        </div>

        <div className="bg-white border border-[#E4D9C8] rounded-xl p-6">
          <ShieldCheck className="w-6 h-6 text-[#9A6F26] mb-3" />
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16] mb-2">
            Independent Lab Testing
          </h2>
          <p className="text-sm text-[#6B5E52] leading-relaxed">
            Every Nepali Rudraksha bead—from Nirakar Zero Mukhi to 5 Mukhi—is verified for natural
            internal compartments without glue or artificial carving.
          </p>
        </div>

        <div className="bg-white border border-[#E4D9C8] rounded-xl p-6">
          <Sparkles className="w-6 h-6 text-[#9A6F26] mb-3" />
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16] mb-2">
            Sankalp &amp; Consecration
          </h2>
          <p className="text-sm text-[#6B5E52] leading-relaxed">
            Upon request at checkout, Vedic pandits perform Rudrabhishekam and Prana-Pratishtha in
            your family&apos;s name and Gotra before fast national &amp; international dispatch.
          </p>
        </div>
      </div>
    </main>
  );
}
