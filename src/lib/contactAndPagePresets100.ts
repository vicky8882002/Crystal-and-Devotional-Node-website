import type {ContactPageConfig} from './storeTypes.ts';

export interface StudioPaletteSpec {
  id: number;
  name: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  border: string;
}

export const STUDIO_10_PALETTES: StudioPaletteSpec[] = [
  {
    id: 1,
    name: 'Sacred Ivory & Vermilion',
    bg: '#FAF7F2',
    surface: '#FFFFFF',
    text: '#1F1A16',
    muted: '#6B5E52',
    accent: '#7A241D',
    accentText: '#FAF7F2',
    border: '#E4D9C8',
  },
  {
    id: 2,
    name: 'Emerald Sanctuary & Gold',
    bg: '#F8F6F0',
    surface: '#FFFFFF',
    text: '#0F2920',
    muted: '#4B6359',
    accent: '#0A4D38',
    accentText: '#F6E8C3',
    border: '#D7D1C2',
  },
  {
    id: 3,
    name: 'Minimal Mono Studio',
    bg: '#F7F7F7',
    surface: '#FFFFFF',
    text: '#111111',
    muted: '#595959',
    accent: '#181818',
    accentText: '#FFFFFF',
    border: '#DFDFDF',
  },
  {
    id: 4,
    name: 'Obsidian Midnight & Brass',
    bg: '#121110',
    surface: '#1C1A18',
    text: '#F5EFE6',
    muted: '#B5AAA0',
    accent: '#D4A853',
    accentText: '#121110',
    border: '#322E29',
  },
  {
    id: 5,
    name: 'Royal Sapphire Slate',
    bg: '#F4F7FB',
    surface: '#FFFFFF',
    text: '#142033',
    muted: '#52627A',
    accent: '#1D4ED8',
    accentText: '#FFFFFF',
    border: '#D8E1EE',
  },
  {
    id: 6,
    name: 'Terracotta Sand & Ochre',
    bg: '#FDF8F3',
    surface: '#FFFFFF',
    text: '#2B1C14',
    muted: '#735B4E',
    accent: '#B45309',
    accentText: '#FFFFFF',
    border: '#EAD8C7',
  },
  {
    id: 7,
    name: 'Botanical Sage & Cedar',
    bg: '#F4F7F4',
    surface: '#FFFFFF',
    text: '#1C2A21',
    muted: '#526458',
    accent: '#2E6F40',
    accentText: '#FFFFFF',
    border: '#D5E0D7',
  },
  {
    id: 8,
    name: 'Imperial Plum & Champagne',
    bg: '#FAF6FA',
    surface: '#FFFFFF',
    text: '#261829',
    muted: '#6A546E',
    accent: '#6B2158',
    accentText: '#FAF6FA',
    border: '#E6D6E8',
  },
  {
    id: 9,
    name: 'Nordic Porcelain & Cobalt',
    bg: '#FFFFFF',
    surface: '#F6F8FA',
    text: '#0F172A',
    muted: '#475569',
    accent: '#0F4C81',
    accentText: '#FFFFFF',
    border: '#E2E8F0',
  },
  {
    id: 10,
    name: 'Charcoal & Crimson Editorial',
    bg: '#18181B',
    surface: '#232329',
    text: '#F4F4F5',
    muted: '#A1A1AA',
    accent: '#DC2626',
    accentText: '#FFFFFF',
    border: '#34343D',
  },
];

export type ContactPageLayoutKey =
  | 'split_concierge_card'
  | 'hero_band_3col'
  | 'centered_editorial_form'
  | 'asymmetric_faq_split'
  | 'whatsapp_direct_desk'
  | 'minimal_hairline_grid'
  | 'department_routing_cards'
  | 'showroom_map_banner'
  | 'compact_help_hub'
  | 'boutique_atelier_card';

export interface ContactPageArchetype {
  index: number;
  key: ContactPageLayoutKey;
  name: string;
  description: string;
}

export const CONTACT_PAGE_ARCHETYPES_10: ContactPageArchetype[] = [
  {index: 0, key: 'split_concierge_card', name: 'Split Concierge Card', description: 'Classic 5/7 info stack and clean inquiry form'},
  {index: 1, key: 'hero_band_3col', name: 'Hero Band + 3-Col Channels', description: 'Top accent banner above 3 channel cards and wide form'},
  {index: 2, key: 'centered_editorial_form', name: 'Centered Editorial Studio', description: 'Single-column centered luxury form with bottom info strip'},
  {index: 3, key: 'asymmetric_faq_split', name: 'FAQ + Inquiry Split', description: 'Accordion FAQs paired with direct consultation form'},
  {index: 4, key: 'whatsapp_direct_desk', name: 'Live WhatsApp & Direct Desk', description: 'Instant WhatsApp CTA card + quick response desk'},
  {index: 5, key: 'minimal_hairline_grid', name: 'Minimal Hairline Grid', description: 'Architectural ruled borders with crisp tabular studio details'},
  {index: 6, key: 'department_routing_cards', name: 'Department Routing Hub', description: 'Pre-routed support cards for Orders, Wholesale & Guidance'},
  {index: 7, key: 'showroom_map_banner', name: 'Sanctum Flagship Banner', description: 'Prominent showroom address, visiting hours & appointment form'},
  {index: 8, key: 'compact_help_hub', name: 'Compact Marketplace Help Hub', description: 'Dense quick-help directory with compact message box'},
  {index: 9, key: 'boutique_atelier_card', name: 'Boutique Atelier Split', description: 'Editorial form on left, studio card & FAQs on right'},
];

export interface ContactPageStylePreset {
  id: number;
  code: string;
  name: string;
  archetype: ContactPageArchetype;
  palette: StudioPaletteSpec;
}

export const CONTACT_PAGE_100_STYLES: ContactPageStylePreset[] = Array.from({length: 100}, (_, idx) => {
  const arch = CONTACT_PAGE_ARCHETYPES_10[Math.floor(idx / 10)];
  const pal = STUDIO_10_PALETTES[idx % 10];
  const id = idx + 1;
  return {
    id,
    code: `CNT-${String(id).padStart(3, '0')}`,
    name: `${arch.name} · ${pal.name}`,
    archetype: arch,
    palette: pal,
  };
});

export function getContactPageStylePreset(id?: number): ContactPageStylePreset {
  const safeId = Math.max(1, Math.min(100, Math.round(Number(id || 1))));
  return CONTACT_PAGE_100_STYLES[safeId - 1] || CONTACT_PAGE_100_STYLES[0];
}

export type PagePostLayoutKey =
  | 'editorial_classic'
  | 'full_bleed_hero'
  | 'split_title_media'
  | 'sticky_toc_rail'
  | 'magazine_columns'
  | 'minimal_prose_focus'
  | 'card_archive_showcase'
  | 'framed_sanctum_scroll'
  | 'journal_masthead'
  | 'compact_knowledge_doc';

export interface PagePostArchetype {
  index: number;
  key: PagePostLayoutKey;
  name: string;
  description: string;
}

export const PAGE_POST_ARCHETYPES_10: PagePostArchetype[] = [
  {index: 0, key: 'editorial_classic', name: 'Editorial Classic', description: 'Clean hero banner above structured article flow'},
  {index: 1, key: 'full_bleed_hero', name: 'Full-Bleed Overlay Hero', description: 'Atmospheric featured banner with title overlay'},
  {index: 2, key: 'split_title_media', name: 'Split Title & Featured Media', description: '2-column header pairing headline and cover photo'},
  {index: 3, key: 'sticky_toc_rail', name: 'Sidebar Index + Reader', description: 'Left post directory & highlights rail with article body'},
  {index: 4, key: 'magazine_columns', name: 'Magazine Feature Spread', description: 'Centered drop-cap masthead & multi-block editorial cadence'},
  {index: 5, key: 'minimal_prose_focus', name: 'Minimalist Serif Reader', description: 'Distraction-free narrow measure for deep reading'},
  {index: 6, key: 'card_archive_showcase', name: 'Framed Archive Showcase', description: 'Elevated card surface with crisp header metadata'},
  {index: 7, key: 'framed_sanctum_scroll', name: 'Framed Heritage Border', description: 'Double-ruled heirloom border framing the article'},
  {index: 8, key: 'journal_masthead', name: 'Journal Masthead Edition', description: 'Issue masthead rule bar above rich media blocks'},
  {index: 9, key: 'compact_knowledge_doc', name: 'Knowledge Guide Layout', description: 'Structured reference view ideal for care & ritual guides'},
];

export interface PagePostStylePreset {
  id: number;
  code: string;
  name: string;
  archetype: PagePostArchetype;
  palette: StudioPaletteSpec;
}

export const PAGE_POST_100_STYLES: PagePostStylePreset[] = Array.from({length: 100}, (_, idx) => {
  const arch = PAGE_POST_ARCHETYPES_10[Math.floor(idx / 10)];
  const pal = STUDIO_10_PALETTES[idx % 10];
  const id = idx + 1;
  return {
    id,
    code: `PG-${String(id).padStart(3, '0')}`,
    name: `${arch.name} · ${pal.name}`,
    archetype: arch,
    palette: pal,
  };
});

export function getPagePostStylePreset(id?: number): PagePostStylePreset {
  const safeId = Math.max(1, Math.min(100, Math.round(Number(id || 1))));
  return PAGE_POST_100_STYLES[safeId - 1] || PAGE_POST_100_STYLES[0];
}

export const DEFAULT_CONTACT_PAGE_CONFIG: ContactPageConfig = {
  eyebrow: 'Concierge & Customer Support',
  heading: 'Contact Us',
  subtitle:
    'Questions about product authenticity, order tracking, wholesale sanctuary orders, or international courier dispatch? Reach our desk directly.',
  officeTitle: 'Sanctum Studio & Dispatch Desk',
  officeAddress: 'Dashashwamedh Heritage Enclave, Varanasi — 221001, Uttar Pradesh, India',
  workingHours: 'Monday – Saturday · 10:00 AM to 7:00 PM IST',
  whatsappNumber: '+91 98765 43210',
  mapEmbedNote: 'Open for scheduled appointments & verified pickup orders',
  showMapCard: true,
  showFaqSection: true,
  showDirectChannels: true,
  formHeading: 'Send an Inquiry',
  submitButtonText: 'Send Message',
  subjectOptions: [
    'Product Consultation & Authenticity Check',
    'Order & Courier Tracking Support',
    'Custom & Temple Bulk Order',
    'Multi-Seller & Partnership Inquiry',
    'Payment / Return & RMA Assistance',
  ],
  faqs: [
    {
      id: 'cfaq-1',
      question: 'How long does national & international delivery take?',
      answer:
        'Domestic metro parcels arrive in 2–4 business days and rest of India in 4–6 days. International air express dispatches worldwide in 6–10 business days with tracking.',
    },
    {
      id: 'cfaq-2',
      question: 'Can I request lab certification or video inspection before shipping?',
      answer:
        'Yes. Mention your request in the inquiry form or order note and our quality team will share batch photographs and inspection details.',
    },
    {
      id: 'cfaq-3',
      question: 'How do returns, exchanges, or marketplace seller disputes work?',
      answer:
        'Sign in to your Devotee Account → Order History to submit an RMA return or dispute ticket, or email our support desk with your order number.',
    },
  ],
  customColorsEnabled: false,
  bgColor: '#FAF7F2',
  surfaceBgColor: '#FFFFFF',
  textColor: '#1F1A16',
  mutedTextColor: '#6B5E52',
  accentColor: '#7A241D',
  borderColor: '#E4D9C8',
};
