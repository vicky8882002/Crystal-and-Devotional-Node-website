import {useCallback, useEffect, useState} from 'react';
import {AboutUsPage} from './components/AboutUsPage.tsx';
import {AdminPanel} from './components/AdminPanel.tsx';
import {CartCheckoutPage, type PublicGatewayOption} from './components/CartCheckoutPage.tsx';
import {CartDrawer} from './components/CartDrawer.tsx';
import {CategoryPage} from './components/CategoryPage.tsx';
import {ContactUsPage} from './components/ContactUsPage.tsx';
import {CountdownTimer} from './components/CountdownTimer.tsx';
import {CustomerAccountPage} from './components/CustomerAccountPage.tsx';
import {FestivalBackdrop} from './components/FestivalBackdrop.tsx';
import {Navbar, type ActiveRoute} from './components/Navbar.tsx';
import {PoliciesPage} from './components/PoliciesPage.tsx';
import {ProductDetailView} from './components/ProductDetailView.tsx';
import {StorefrontHome} from './components/StorefrontHome.tsx';
import {TrackOrderPage} from './components/TrackOrderPage.tsx';
import {
  DEFAULT_CURRENCY_CONFIG,
  type CartItem,
  type CurrencyCode,
  type CustomerProfile,
  type FestivalRuntimeInfo,
  type HomepageContent,
  type MenuItemConfig,
  type Product,
} from './lib/storeTypes.ts';

const FALLBACK_MENU_ITEMS: MenuItemConfig[] = [
  {id: 'menu-home', label: 'Home', linkType: 'home', enabled: true},
  {id: 'menu-all', label: 'All Categories', linkType: 'category', categorySlug: 'all', enabled: true},
  {id: 'menu-rudraksha', label: 'Rudraksha', linkType: 'category', categorySlug: 'rudraksha', enabled: true},
  {id: 'menu-brass', label: 'Brass Idols', linkType: 'category', categorySlug: 'brass-idols', enabled: true},
  {id: 'menu-malas', label: 'Sacred Malas', linkType: 'category', categorySlug: 'sacred-malas', enabled: true},
  {id: 'menu-shivling', label: 'Shivlings', linkType: 'category', categorySlug: 'shivlings-yantras', enabled: true},
  {id: 'menu-track', label: 'Track Order', linkType: 'track', enabled: true},
  {id: 'menu-about', label: 'About Us', linkType: 'about', enabled: true},
  {id: 'menu-contact', label: 'Contact Us', linkType: 'contact', enabled: true},
  {id: 'menu-admin', label: 'Admin', linkType: 'admin', enabled: true},
];

const FALLBACK_HOMEPAGE_CONTENT: HomepageContent = {
  pageCountdown: {
    enabled: true,
    label: 'Sacred Sanctum & Free 5 Mukhi Prepaid Gift Offer Ends In',
    endsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    pages: ['home', 'category', 'product', 'cart', 'track', 'about', 'contact', 'policies'],
  },
  summerBanner: {
    enabled: true,
    eyebrow: 'Summer Sanctum Edit · Grishma Season',
    title: 'Keep Your Daily Sadhana Serene & Cool This Summer',
    subtitle:
      'Hand-selected Nepali Rudraksha beads, cooling Sphatik Shivlings, and breathable wooden malas crafted for summer meditation and daily temple worship.',
    ctaLabel: 'Explore Summer Collection',
    targetCategory: 'All',
    imageUrl: '/src/assets/images/banner_summer_sanctum_1796473100604.jpg',
  },
  allSplitLeftBanner: {
    eyebrow: 'Rare Himalayan Batch',
    title: 'Lab-Certified Nepal Rudraksha Beads',
    subtitle: 'Hand-selected Nirakar, 5 Mukhi & Panchdhatu pendants with X-ray certificates.',
    ctaLabel: 'Shop Rudraksha',
    targetCategory: 'Rudraksha',
    imageUrl: '/src/assets/images/banner_rudraksha_japa_1796473734777.jpg',
  },
  allSplitRightBanner: {
    eyebrow: 'Kumbakonam Foundry',
    title: 'Heirloom Chola Lost-Wax Brass Idols',
    subtitle: 'Master-cast temple murtis and antique brass deepams crafted for home altars.',
    ctaLabel: 'Shop Brass Idols',
    targetCategory: 'Brass Idols',
    imageUrl: '/src/assets/images/banner_temple_brass_1796473734125.jpg',
  },
  categories: [
    {
      id: 'cat-rudraksha',
      name: 'Rudraksha',
      slug: 'rudraksha',
      subtitle: 'Rare Nirakar & 1–14 Mukhi Nepal beads',
      imageUrl: '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
      showOnHome: true,
      splitLeftBanner: {
        eyebrow: 'Rudraksha Lineage',
        title: 'Nirakar (Zero Mukhi) Sacred Beads',
        subtitle: 'Meditation centerpiece symbolizing formless Paramatma.',
        ctaLabel: 'Explore Rudraksha',
        targetCategory: 'Rudraksha',
        imageUrl: '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
      },
      splitRightBanner: {
        eyebrow: 'Prepaid Sanctuary Gift',
        title: 'Nepali 5 Mukhi Everyday Japa Beads',
        subtitle: 'Balanced golden beads ready for silk-thread or silver capping.',
        ctaLabel: 'View 5 Mukhi',
        targetCategory: 'Rudraksha',
        imageUrl: '/src/assets/images/product_five_mukhi_rudraksha_1796471960860.jpg',
      },
      fullBanner: {
        eyebrow: 'Kashi Lab Certification Included',
        title: 'Every Himalayan Bead Inspected for Natural Botanical Cavities',
        subtitle:
          'Add Kashi Temple Prana-Pratishtha in your family Gotra on any Rudraksha order.',
        ctaLabel: 'Browse All Rudraksha',
        targetCategory: 'Rudraksha',
        imageUrl: '/src/assets/images/banner_rudraksha_japa_1796473734777.jpg',
      },
    },
    {
      id: 'cat-brass',
      name: 'Brass Idols',
      slug: 'brass-idols',
      subtitle: 'Kumbakonam lost-wax Chola murtis',
      imageUrl: '/src/assets/images/product_brass_ganesha_1796471961255.jpg',
      showOnHome: true,
      splitLeftBanner: {
        eyebrow: 'Madhuchista Vidhana',
        title: 'Hand-Chiseled Solid Brass Murtis',
        subtitle: 'Single-pour temple bronze & brass idols aged with natural patina.',
        ctaLabel: 'Explore Brass Idols',
        targetCategory: 'Brass Idols',
        imageUrl: '/src/assets/images/product_brass_ganesha_1796471961255.jpg',
      },
      splitRightBanner: {
        eyebrow: 'Home Sanctum Lamps',
        title: 'Auspicious Lamps & Altar Bells',
        subtitle: 'Heavy-gauge brass diyas forged for morning and sandhya aarti.',
        ctaLabel: 'Shop Altar Brass',
        targetCategory: 'Brass Idols',
        imageUrl: '/src/assets/images/banner_temple_brass_1796473734125.jpg',
      },
      fullBanner: {
        eyebrow: 'Generational Sthapati Craftsmanship',
        title: 'Invite Timeless Chola Temple Elegance Into Your Puja Room',
        subtitle:
          'Carefully wrapped in cushioned archival boxes with pan-India Shiprocket Air delivery.',
        ctaLabel: 'Discover Brass Murtis',
        targetCategory: 'Brass Idols',
        imageUrl: '/src/assets/images/banner_temple_brass_1796473734125.jpg',
      },
    },
    {
      id: 'cat-malas',
      name: 'Sacred Malas',
      slug: 'sacred-malas',
      subtitle: '108-bead Karungali & meditation rosaries',
      imageUrl: '/src/assets/images/product_karungali_mala_1796471962038.jpg',
      showOnHome: true,
      splitLeftBanner: {
        eyebrow: '108+1 Knotted Tradition',
        title: 'Unbleached Karungali Ebony Malas',
        subtitle: 'Naturally dense heartwood beads prized for mantra japa and grounding.',
        ctaLabel: 'Shop Karungali Malas',
        targetCategory: 'Sacred Malas',
        imageUrl: '/src/assets/images/product_karungali_mala_1796471962038.jpg',
      },
      splitRightBanner: {
        eyebrow: 'Meditation Essentials',
        title: 'Rudraksha & Sandalwood Japa Sets',
        subtitle: 'Hand-knotted by Banaras artisans with Sumeru guru bead.',
        ctaLabel: 'View All Malas',
        targetCategory: 'Sacred Malas',
        imageUrl: '/src/assets/images/banner_rudraksha_japa_1796473734777.jpg',
      },
      fullBanner: {
        eyebrow: 'Breathable Summer Sadhana',
        title: 'Count Every Mantra on Unpainted Natural Woods & Seeds',
        subtitle:
          'Zero artificial dye, zero polish — pure tactile grip built for decades of daily japa.',
        ctaLabel: 'Shop Sacred Malas',
        targetCategory: 'Sacred Malas',
        imageUrl: '/src/assets/images/banner_summer_sanctum_1796473100604.jpg',
      },
    },
    {
      id: 'cat-shivling',
      name: 'Shivlings & Yantras',
      slug: 'shivlings-yantras',
      subtitle: 'Pure Quartz Sphatik & energized altars',
      imageUrl: '/src/assets/images/product_sphatik_shivling_1796471963545.jpg',
      showOnHome: true,
      splitLeftBanner: {
        eyebrow: 'Naturally Cooling Quartz',
        title: 'Hand-Carved Sphatik Shivlings',
        subtitle: 'Crystal rock quartz suited for daily Jalabhishek & calm energy.',
        ctaLabel: 'Explore Shivlings',
        targetCategory: 'Shivlings & Yantras',
        imageUrl: '/src/assets/images/product_sphatik_shivling_1796471963545.jpg',
      },
      splitRightBanner: {
        eyebrow: 'Brass Jaladhari Pairings',
        title: 'Ready-to-Worship Altar Sets',
        subtitle: 'Includes handcrafted brass yoni base, copper lota & care cloth.',
        ctaLabel: 'View Altar Sets',
        targetCategory: 'Shivlings & Yantras',
        imageUrl: '/src/assets/images/banner_sphatik_puja_1796473734080.jpg',
      },
      fullBanner: {
        eyebrow: 'Pure Natural Crystal Guarantee',
        title: 'Bring Serene Summer Coolness to Daily Abhishek Worship',
        subtitle:
          'Checked under polariscope for natural quartz clarity — never synthetic glass.',
        ctaLabel: 'Explore Shivlings & Yantras',
        targetCategory: 'Shivlings & Yantras',
        imageUrl: '/src/assets/images/banner_sphatik_puja_1796473734080.jpg',
      },
    },
  ],
  storyBanner: {
    eyebrow: 'Our Sacred Heritage',
    title: 'Crafted by Lineage Artisans, Lab-Certified for Modern Devotees',
    body: 'Every bead and murti at Advitya Sanatani Store begins in traditional Himalayan forests or multi-generational Kumbakonam foundries. We partner directly with ethical collectors and master sthapatis so every sacred offering arrives genuine, unbleached, and respected.',
    secondaryBody:
      'Before dispatch, each order undergoes X-ray & botanical inspection and optional Vedic Prana-Pratishtha in Kashi according to your family Gotra.',
    founderNote: 'Direct from Kashi & Kumbakonam Workshops · Pan-India Shiprocket Dispatch',
    imageUrl: '/src/assets/images/banner_heritage_story_1796473100165.jpg',
  },
  testimonials: [
    {
      id: 'test-1',
      customerName: 'Raghavendra Kulkarni',
      locationRole: 'Bengaluru · Architect',
      productPurchased: 'Nirakar (Zero) Mukhi Rudraksha',
      quote:
        'The texture and X-ray lab report gave complete peace of mind. Arrived in a brass casket along with the complimentary 5 Mukhi Nepali bead on prepaid order.',
    },
    {
      id: 'test-2',
      customerName: 'Meenakshi Iyer',
      locationRole: 'Chennai · Bharatanatyam Teacher',
      productPurchased: 'Chola Heritage Brass Ganesha Idol',
      quote:
        'Museum-quality lost-wax casting. The warm patina looks like a true ancestral heirloom in our home mandir.',
    },
    {
      id: 'test-3',
      customerName: 'Dr. Siddharth Verma',
      locationRole: 'Varanasi · Physician',
      productPurchased: 'Pure Quartz Sphatik Shivling',
      quote:
        'Ice-cool natural quartz clarity with zero glass bubbles. Shiprocket tracking and email notifications kept me informed at every step.',
    },
  ],
};

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [homepage, setHomepage] = useState<HomepageContent>(FALLBACK_HOMEPAGE_CONTENT);
  const [menuItems, setMenuItems] = useState<MenuItemConfig[]>(FALLBACK_MENU_ITEMS);
  const [supportEmail, setSupportEmail] = useState<string>('orders@advityasanatani.in');
  const [festival, setFestival] = useState<FestivalRuntimeInfo>(() => {
    const m = new Date().getMonth() + 1;
    return {
      serverMonth: m,
      serverMonthName: new Date().toLocaleString('en-US', {month: 'long'}),
      activeTheme: m === 12 ? 'christmas' : m === 10 || m === 11 ? 'diwali' : 'summer',
      festivalTitle: m === 12 ? 'December Winter & Christmas Edition' : 'Sacred Sanctum Season',
      festivalSubtitle: '',
    };
  });
  const [storeName, setStoreName] = useState<string>('Advitya Sanatani Store');
  const [brandLogoUrl, setBrandLogoUrl] = useState<string>('');
  const [reviewsEnabled, setReviewsEnabled] = useState<boolean>(true);
  const [enabledCurrencies, setEnabledCurrencies] = useState<CurrencyCode[]>([
    'INR',
    'USD',
    'EUR',
    'GBP',
  ]);
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(DEFAULT_CURRENCY_CONFIG.rates);
  const [gateways, setGateways] = useState<PublicGatewayOption[]>([]);
  const [activePage, setActivePage] = useState<ActiveRoute['page']>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p === '/login-admin' || p === '/admin') {
        if (p === '/admin') {
          window.history.replaceState(null, '', '/login-admin');
        }
        return 'admin';
      }
    }
    return 'home';
  });
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>('all');
  const [activeProductSlug, setActiveProductSlug] = useState<string>(
    'nirakar-zero-mukhi-rudraksha',
  );
  const [customerToken, setCustomerToken] = useState<string>('');
  const [customerUser, setCustomerUser] = useState<CustomerProfile | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([
    {
      productId: 'prod-nirakar-zero-mukhi',
      variantId: 'var-unenergized',
      quantity: 1,
    },
  ]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadStoreData = useCallback(async () => {
    try {
      const [prodRes, cfgRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/storefront/config'),
      ]);
      if (prodRes.ok) {
        const data = (await prodRes.json()) as {products: Product[]};
        setProducts(data.products);
      }
      if (cfgRes.ok) {
        const cfg = (await cfgRes.json()) as {
          storeName?: string;
          brandLogoUrl?: string;
          reviewsEnabled?: boolean;
          currency?: {
            defaultCurrency: CurrencyCode;
            enabledCurrencies?: CurrencyCode[];
            rates: Record<CurrencyCode, number>;
          };
          gateways?: PublicGatewayOption[];
          homepage?: HomepageContent;
          menu?: MenuItemConfig[];
          supportEmail?: string;
          festival?: FestivalRuntimeInfo;
        };
        if (cfg.storeName) {
          setStoreName(cfg.storeName);
          document.title = `${cfg.storeName} — Sacred Rudraksha & Temple Artifacts`;
        }
        if (cfg.brandLogoUrl !== undefined) {
          setBrandLogoUrl(cfg.brandLogoUrl);
        }
        if (cfg.reviewsEnabled !== undefined) {
          setReviewsEnabled(cfg.reviewsEnabled);
        }
        if (cfg.currency) {
          setRates(cfg.currency.rates);
          if (cfg.currency.enabledCurrencies && cfg.currency.enabledCurrencies.length > 0) {
            setEnabledCurrencies(cfg.currency.enabledCurrencies);
          }
          setCurrency((prev) => prev || cfg.currency!.defaultCurrency || 'INR');
        }
        if (cfg.gateways) {
          setGateways(cfg.gateways);
        }
        if (cfg.homepage) {
          setHomepage(cfg.homepage);
        }
        if (cfg.menu && cfg.menu.length > 0) {
          setMenuItems(cfg.menu);
        }
        if (cfg.supportEmail) {
          setSupportEmail(cfg.supportEmail);
        }
        if (cfg.festival) {
          setFestival(cfg.festival);
        }
      }
    } catch {
      // Fallbacks already seeded
    }
  }, []);

  useEffect(() => {
    void loadStoreData();
  }, [loadStoreData]);

  function handleNavigateRoute(next: ActiveRoute) {
    if (next.page === 'admin') {
      window.history.pushState(null, '', '/login-admin');
    } else if (
      typeof window !== 'undefined' &&
      (window.location.pathname === '/login-admin' || window.location.pathname === '/admin')
    ) {
      window.history.pushState(null, '', '/');
    }
    if (next.page === 'category') {
      setActiveCategorySlug(next.slug || 'all');
    } else if (next.page === 'product') {
      setActiveProductSlug(next.slug);
    }
    setActivePage(next.page);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

  function handleOpenCategory(categorySlugOrName: string) {
    setActiveCategorySlug(categorySlugOrName || 'all');
    setActivePage('category');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

  function handleSelectProduct(slug: string) {
    setActiveProductSlug(slug);
    setActivePage('product');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

  function handleAddToCart(
    product: Product,
    variantId?: string,
    quantity = 1,
    openCheckout = false,
  ) {
    const resolvedVariantId = variantId || product.variants[0]?.id || 'var-standard';
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === product.id && item.variantId === resolvedVariantId,
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + quantity,
        };
        return updated;
      }
      return [...prev, {productId: product.id, variantId: resolvedVariantId, quantity}];
    });

    if (openCheckout) {
      setDrawerOpen(false);
      setActivePage('cart');
      window.scrollTo({top: 0, behavior: 'smooth'});
    } else {
      setDrawerOpen(true);
    }
  }

  function handleUpdateQty(productId: string, variantId: string, delta: number) {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variantId === variantId
            ? {...item, quantity: item.quantity + delta}
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function handleRemoveItem(productId: string, variantId: string) {
    setCartItems((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variantId === variantId)),
    );
  }

  const totalBagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const selectedProduct =
    products.find((p) => p.slug === activeProductSlug) || products[0] || null;
  const relatedProducts = selectedProduct
    ? products.filter((p) => p.id !== selectedProduct.id)
    : [];

  const navbarRoute: ActiveRoute =
    activePage === 'category'
      ? {page: 'category', slug: activeCategorySlug}
      : activePage === 'product'
        ? {page: 'product', slug: activeProductSlug}
        : {page: activePage};

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1F1A16] relative">
      {/* Server-Month Driven Dynamic Festival Backdrop */}
      <FestivalBackdrop theme={festival.activeTheme} />

      <Navbar
        cartCount={totalBagCount}
        activeRoute={navbarRoute}
        currency={currency}
        rates={rates}
        customerName={customerUser?.name}
        brandLogoUrl={brandLogoUrl || homepage.brandLogoUrl}
        storeName={storeName}
        enabledCurrencies={enabledCurrencies}
        menuItems={menuItems}
        products={products}
        festival={festival}
        onChangeCurrency={setCurrency}
        onOpenCart={() => setDrawerOpen(true)}
        onNavigate={handleNavigateRoute}
        onSelectProduct={handleSelectProduct}
      />

      <div className="flex-1 relative z-20">
        {activePage !== 'admin' &&
          activePage !== 'home' &&
          homepage.pageCountdown?.enabled &&
          (!homepage.pageCountdown.pages ||
            homepage.pageCountdown.pages.includes(activePage as never)) && (
            <CountdownTimer
              enabled={homepage.pageCountdown.enabled}
              endsAt={homepage.pageCountdown.endsAt}
              label={homepage.pageCountdown.label}
              variant="banner"
            />
          )}

        {activePage === 'home' && (
          <StorefrontHome
            products={products}
            homepage={homepage}
            currency={currency}
            rates={rates}
            onSelectProduct={handleSelectProduct}
            onSelectCategory={handleOpenCategory}
            onQuickAdd={(product) => handleAddToCart(product, undefined, 1, false)}
            onOpenAbout={() => handleNavigateRoute({page: 'about'})}
          />
        )}

        {activePage === 'category' && (
          <CategoryPage
            products={products}
            categories={homepage.categories}
            activeCategorySlug={activeCategorySlug}
            currency={currency}
            rates={rates}
            pageCountdown={homepage.pageCountdown}
            onChangeCurrency={setCurrency}
            onSelectCategory={handleOpenCategory}
            onSelectProduct={handleSelectProduct}
            onQuickAdd={(product) => handleAddToCart(product, undefined, 1, false)}
          />
        )}

        {activePage === 'product' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            relatedProducts={relatedProducts}
            currency={currency}
            rates={rates}
            onChangeCurrency={setCurrency}
            onBackHome={() => handleNavigateRoute({page: 'home'})}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
          />
        )}

        {activePage === 'cart' && (
          <CartCheckoutPage
            items={cartItems}
            products={products}
            currency={currency}
            rates={rates}
            gateways={gateways}
            onChangeCurrency={setCurrency}
            onBackHome={() => handleNavigateRoute({page: 'home'})}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onOrderSuccess={() => {
              setCartItems([]);
              void loadStoreData();
            }}
          />
        )}

        {activePage === 'track' && <TrackOrderPage />}

        {activePage === 'about' && (
          <AboutUsPage
            storyBanner={homepage.storyBanner}
            onBrowseCatalog={() => handleOpenCategory('all')}
          />
        )}

        {activePage === 'contact' && <ContactUsPage supportEmail={supportEmail} />}

        {activePage === 'policies' && <PoliciesPage />}

        {activePage === 'account' && (
          <CustomerAccountPage
            token={customerToken}
            user={customerUser}
            currency={currency}
            rates={rates}
            onAuthSuccess={(tok, usr) => {
              setCustomerToken(tok);
              setCustomerUser(usr);
            }}
            onLogout={() => {
              setCustomerToken('');
              setCustomerUser(null);
            }}
          />
        )}

        {activePage === 'admin' && (
          <AdminPanel
            onCatalogUpdated={() => void loadStoreData()}
            onViewProduct={handleSelectProduct}
          />
        )}
      </div>

      <CartDrawer
        open={drawerOpen}
        items={cartItems}
        products={products}
        currency={currency}
        rates={rates}
        onClose={() => setDrawerOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onGoToCartPage={() => handleNavigateRoute({page: 'cart'})}
      />

      <footer className="border-t border-[#E4D9C8] bg-[#F3ECE1] py-10 relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <p className="font-display text-xl font-bold text-[#1F1A16]">{storeName || 'Advitya Sanatani Store'}</p>
            <p className="text-xs text-[#6B5E52] mt-1">
              Authentic Himalayan Rudraksha · Razorpay, Cashfree, PhonePe, Paytm, PayU &amp;
              Shiprocket Express
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#4A3F35]">
            <button
              type="button"
              onClick={() => handleNavigateRoute({page: 'home'})}
              className="hover:text-[#7A241D] cursor-pointer"
            >
              Collection
            </button>
            <button
              type="button"
              onClick={() => handleNavigateRoute({page: 'track'})}
              className="hover:text-[#7A241D] cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => handleNavigateRoute({page: 'about'})}
              className="hover:text-[#7A241D] cursor-pointer"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => handleNavigateRoute({page: 'contact'})}
              className="hover:text-[#7A241D] cursor-pointer"
            >
              Contact Us
            </button>
            <button
              type="button"
              onClick={() => handleNavigateRoute({page: 'policies'})}
              className="hover:text-[#7A241D] cursor-pointer"
            >
              Policies &amp; Terms
            </button>
            <button
              type="button"
              onClick={() => handleNavigateRoute({page: 'account'})}
              className="hover:text-[#7A241D] cursor-pointer"
            >
              {customerUser ? 'My Account' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => handleNavigateRoute({page: 'admin'})}
              className="hover:text-[#7A241D] cursor-pointer"
            >
              Admin Panel
            </button>
          </div>
          <p className="text-xs text-[#8C7E70]">© 2026 Advitya Sanatani Store</p>
        </div>
      </footer>
    </div>
  );
}
