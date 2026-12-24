import {ArrowRight, Search, X} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';

export interface AdminSearchEntry {
  id: string;
  label: string;
  group: string;
  tabId: string;
  colorSectionId?: string;
  keywords: string;
}

export const ADMIN_SEARCH_ENTRIES: AdminSearchEntry[] = [
  // Primary Tabs
  {id: 'tab-overview', label: 'Overview & Dashboard', group: 'Store', tabId: 'overview', keywords: 'home stats revenue summary dashboard'},
  {id: 'tab-products', label: 'All Products Catalog', group: 'Catalog', tabId: 'products', keywords: 'product list inventory sku price stock edit duplicate'},
  {id: 'tab-editor', label: 'Add / Edit Product', group: 'Catalog', tabId: 'editor', keywords: 'new product image gallery 1200x896 floating icons slug permalink price description variants'},
  {id: 'tab-categories', label: 'Categories Manager', group: 'Catalog', tabId: 'categories', keywords: 'category highlight banner countdown slug'},
  {id: 'tab-menu', label: 'Menu & Search Bar Builder', group: 'Design', tabId: 'menu', keywords: 'header menu navigation ajax search style dropdown mega menu top bar'},
  {id: 'tab-front-theme', label: 'Front Page Theme (500 Styles)', group: 'Design', tabId: 'front_page_theme', keywords: 'theme 500 preset style palette homepage look'},
  {id: 'tab-cat-studio', label: 'Category Page Studio (200 Styles)', group: 'Design', tabId: 'category_page_studio', keywords: 'archive filter layout grid category colors'},
  {id: 'tab-homepage', label: 'Home Page Edit & Product Page Studio', group: 'Design', tabId: 'homepage', keywords: 'hero banner story testimonial section builder drag drop button styles product page studio'},
  {id: 'tab-colors', label: 'Color & Size Studio', group: 'Design', tabId: 'colors', keywords: 'colors palette hex font size pixel override background text accent'},
  {id: 'tab-footer', label: 'Footer Studio (100 Styles & Builder)', group: 'Design', tabId: 'footer_studio', keywords: 'footer links newsletter copyright colors columns'},
  {id: 'tab-cart-studio', label: 'Cart Page & Themes (100)', group: 'Design', tabId: 'cart_studio', keywords: 'cart bag 100 themes colors coupon cross sell separate cart page'},
  {id: 'tab-checkout-studio', label: 'Checkout & Address Fields (100)', group: 'Design', tabId: 'checkout_studio', keywords: 'checkout 100 themes billing shipping same separate address fields add delete'},
  {id: 'tab-media', label: 'Media Library', group: 'Content', tabId: 'media', keywords: 'upload image photo video gallery file name'},
  {id: 'tab-size-charts', label: 'Size Charts', group: 'Catalog', tabId: 'size_charts', keywords: 'size guide measurement table preset'},
  {id: 'tab-spec-templates', label: 'Specification & Tab Templates', group: 'Catalog', tabId: 'spec_templates', keywords: 'custom specs tabs product attributes table'},
  {id: 'tab-shortcodes', label: 'Shortcodes Manager', group: 'Content', tabId: 'shortcodes', keywords: 'shortcode placeholder orderNumber statusLabel custom variable'},
  {id: 'tab-orders', label: 'Orders & Bookings', group: 'Sales', tabId: 'orders', keywords: 'order tracking courier shiprocket sync manual email sms upi verify reject refund notes log grid list'},
  {id: 'tab-reviews', label: 'Reviews & Questions (Q&A)', group: 'Sales', tabId: 'reviews', keywords: 'customer rating star review q&a answer moderate'},
  {id: 'tab-coupons', label: 'Coupons & Discounts', group: 'Sales', tabId: 'coupons', keywords: 'promo code discount percentage flat free shipping'},
  {id: 'tab-shipping-tax', label: 'Shipping & Tax Rules', group: 'Sales', tabId: 'shipping_tax', keywords: 'gst tax zone courier shiprocket weight shipping class pin code'},
  {id: 'tab-payments', label: 'Payment Gateways & UPI Direct', group: 'Sales', tabId: 'payments', keywords: 'razorpay stripe upi qr cod payment name gateway'},
  {id: 'tab-invoice', label: 'Invoice PDF Setup', group: 'Sales', tabId: 'invoice', keywords: 'pdf invoice gst header footer logo color company'},
  {id: 'tab-cms', label: 'CMS Posts & Pages', group: 'Content', tabId: 'cms', keywords: 'blog post page policy about contact publish'},
  {id: 'tab-analytics', label: 'Analytics & Feeds', group: 'Growth', tabId: 'analytics', keywords: 'ga4 pixel meta merchant feed sitemap seo'},
  {id: 'tab-multi-seller', label: 'Multi-Seller & Commission', group: 'Marketplace', tabId: 'multi_seller', keywords: 'vendor seller commission payout approval'},
  {id: 'tab-notifications', label: 'Email & Alerts', group: 'Messaging', tabId: 'notifications', keywords: 'smtp email template header footer drag drop test send order email'},
  {id: 'tab-sms', label: 'SMS Providers (ON/OFF)', group: 'Messaging', tabId: 'sms', keywords: 'sms dlt msg91 twilio fast2skill exotel gupshup toggle on off template'},
  {id: 'tab-promo', label: 'Offers & Campaigns', group: 'Marketing', tabId: 'promo_campaigns', keywords: 'promotional email sms canvas offer template segment inactive 5 star customer age'},
  {id: 'tab-security', label: 'Roles, Users & 2FA', group: 'System', tabId: 'security', keywords: 'password admin role user 2fa otp login path security'},
  {id: 'tab-webhooks', label: 'HPOS, Webhooks & CLI', group: 'System', tabId: 'webhooks_cli', keywords: 'webhook api sync backup database'},
  {id: 'tab-php', label: 'PHP + DB Download', group: 'System', tabId: 'php', keywords: 'export download zip php sql backup'},

  // Deep Color Studio Jump Links
  {id: 'color-cart', label: 'Cart & Slide-Out Bag Colors', group: 'Color Studio', tabId: 'colors', colorSectionId: 'cart_colors', keywords: 'cart drawer mini bag checkout button color'},
  {id: 'color-logo', label: 'Brand Logo Frame & Tint Colors', group: 'Color Studio', tabId: 'colors', colorSectionId: 'logo_colors', keywords: 'logo border background tint radius padding color'},
  {id: 'color-desc', label: 'Product Description & Spec Table Colors', group: 'Color Studio', tabId: 'colors', colorSectionId: 'product_desc_colors', keywords: 'product description table tab color'},
  {id: 'color-test', label: 'Customer Testimonials Colors', group: 'Color Studio', tabId: 'colors', colorSectionId: 'testimonials_colors', keywords: 'testimonial quote card background accent color'},
  {id: 'color-grev', label: 'Google Business Reviews Colors', group: 'Color Studio', tabId: 'colors', colorSectionId: 'google_reviews_colors', keywords: 'google reviews stars card background color'},
  {id: 'color-typo', label: 'Typography & Pixel Font Sizes (px)', group: 'Color Studio', tabId: 'colors', colorSectionId: 'typography_sizes', keywords: 'font size h1 h2 body price title pixels typography'},

  // Deep Feature Jump Links
  {id: 'feat-floating-icons', label: '1200×896 Image Floating Background Icons', group: 'Product Editor', tabId: 'editor', keywords: 'floating icons margin background color 1200 896 upscale crop'},
  {id: 'feat-storefront-toggles', label: 'Storefront Features (Wishlist, Free Shipping Bar, Recently Viewed, Sticky Cart)', group: 'Design', tabId: 'homepage', keywords: 'on off toggle wishlist free shipping progress bar recently viewed sticky add to cart share button'},
  {id: 'feat-buttons', label: 'Global Button Styles & Per-Button Colors', group: 'Design', tabId: 'homepage', keywords: 'add to cart buy now checkout button color 200 styles'},
  {id: 'feat-email-builder', label: 'Email Header & Footer Drag-and-Drop Colors', group: 'Messaging', tabId: 'notifications', keywords: 'email header footer colors drag drop logo table image preview'},
  {id: 'feat-inv-colors', label: 'Invoice PDF Color Settings', group: 'Sales', tabId: 'invoice', keywords: 'invoice header bg gold accent body promo color'},
];

interface AdminQuickSearchProps {
  allowedTabIds: Set<string>;
  onSelectEntry: (entry: AdminSearchEntry) => void;
}

export function AdminQuickSearch({allowedTabIds, onSelectEntry}: AdminQuickSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const accessible = ADMIN_SEARCH_ENTRIES.filter((e) => allowedTabIds.has(e.tabId));
    if (!q) return accessible.slice(0, 12);
    const terms = q.split(/\s+/).filter(Boolean);
    return accessible
      .filter((entry) => {
        const hay = `${entry.label} ${entry.group} ${entry.keywords}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 16);
  }, [query, allowedTabIds]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const pick = (entry: AdminSearchEntry) => {
    onSelectEntry(entry);
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  return (
    <div ref={boxRef} className="relative w-full max-w-xl">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-[#7A241D] absolute left-3 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
              setActiveIdx((i) => Math.min(results.length - 1, i + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIdx((i) => Math.max(0, i - 1));
            } else if (e.key === 'Enter' && results[activeIdx]) {
              e.preventDefault();
              pick(results[activeIdx]);
            } else if (e.key === 'Escape') {
              setOpen(false);
              inputRef.current?.blur();
            }
          }}
          placeholder="Search admin options, colors, SMS, offers, orders… (Ctrl+K)"
          aria-label="Search admin panel options"
          className="w-full pl-9 pr-14 py-2 text-xs sm:text-sm bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-[#1F1A16] placeholder:text-[#8C7D6B] focus:outline-none focus:border-[#7A241D] focus:ring-2 focus:ring-[#7A241D]/15"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear admin search"
            className="absolute right-2.5 p-1 rounded text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span className="hidden sm:inline-block absolute right-2.5 px-1.5 py-0.5 text-[10px] font-semibold text-[#6B5E52] bg-white border border-[#E4D9C8] rounded pointer-events-none">
            Ctrl+K
          </span>
        )}
      </div>

      {open && (
        <div
          role="listbox"
          aria-label="Admin search results"
          className="absolute left-0 right-0 mt-1.5 bg-white border border-[#D8CBB8] rounded-xl shadow-2xl z-[80] max-h-80 overflow-y-auto py-1.5"
        >
          {results.length === 0 ? (
            <div className="px-4 py-5 text-center text-xs text-[#6B5E52]">
              No matching admin options found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((entry, idx) => (
              <button
                key={entry.id}
                type="button"
                role="option"
                aria-selected={idx === activeIdx}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => pick(entry)}
                className={`w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                  idx === activeIdx
                    ? 'bg-[#FDF4EC] text-[#7A241D]'
                    : 'text-[#1F1A16] hover:bg-[#FAF7F2]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{entry.label}</p>
                  <p className="text-[10px] text-[#6B5E52] truncate">{entry.group}</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
