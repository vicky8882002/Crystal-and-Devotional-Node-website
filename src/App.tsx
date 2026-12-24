import {CheckCircle2} from 'lucide-react';
import {lazy, Suspense, useCallback, useEffect, useState} from 'react';
import type {PublicGatewayOption} from './components/CartCheckoutPage.tsx';
import {CartDrawer} from './components/CartDrawer.tsx';
import {WishlistDrawer} from './components/WishlistDrawer.tsx';
import {CountdownTimer} from './components/CountdownTimer.tsx';
import {FestivalBackdrop} from './components/FestivalBackdrop.tsx';
import {Navbar, type ActiveRoute} from './components/Navbar.tsx';
import {SideMenuPanel} from './components/SideMenuPanel.tsx';
import {StorefrontFooter} from './components/StorefrontFooter.tsx';
import {StorefrontHome} from './components/StorefrontHome.tsx';
import {ensureGoogleTranslateMounted} from './components/GoogleTranslateControl.tsx';
import {
  DEFAULT_LOGIN_PANELS_CONFIG,
  type LoginPanelsConfig,
} from './lib/loginPanelDesigns.ts';
import {
  DEFAULT_CART_PAGE_CONFIG,
  DEFAULT_CHECKOUT_PAGE_CONFIG,
  type CartPageConfig,
  type CheckoutPageConfig,
} from './lib/cartCheckoutThemes.ts';

const AboutUsPage = lazy(() =>
  import('./components/AboutUsPage.tsx').then((m) => ({default: m.AboutUsPage})),
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel.tsx').then((m) => ({default: m.AdminPanel})),
);
const CartCheckoutPage = lazy(() =>
  import('./components/CartCheckoutPage.tsx').then((m) => ({default: m.CartCheckoutPage})),
);
const CategoryPage = lazy(() =>
  import('./components/CategoryPage.tsx').then((m) => ({default: m.CategoryPage})),
);
const CmsPageView = lazy(() =>
  import('./components/CmsPageView.tsx').then((m) => ({default: m.CmsPageView})),
);
const ContactUsPage = lazy(() =>
  import('./components/ContactUsPage.tsx').then((m) => ({default: m.ContactUsPage})),
);
const CustomerAccountPage = lazy(() =>
  import('./components/CustomerAccountPage.tsx').then((m) => ({default: m.CustomerAccountPage})),
);
const PoliciesPage = lazy(() =>
  import('./components/PoliciesPage.tsx').then((m) => ({default: m.PoliciesPage})),
);
const ProductDetailView = lazy(() =>
  import('./components/ProductDetailView.tsx').then((m) => ({default: m.ProductDetailView})),
);
const TrackOrderPage = lazy(() =>
  import('./components/TrackOrderPage.tsx').then((m) => ({default: m.TrackOrderPage})),
);
const VendorStorefrontPage = lazy(() =>
  import('./components/VendorStorefrontPage.tsx').then((m) => ({default: m.VendorStorefrontPage})),
);
import {getButtonStylePreset} from './lib/commerceDesignPresets.ts';
import {DEFAULT_CONTACT_PAGE_CONFIG} from './lib/contactAndPagePresets100.ts';
import {setRuntimeCustomShortcodes} from './lib/shortcodesCatalog.ts';
import {
  DEFAULT_CATEGORY_PAGE_CONFIG,
  DEFAULT_CURRENCY_CONFIG,
  DEFAULT_FRONT_PAGE_DESIGN,
  DEFAULT_SHIPPING_METHODS,
  DEFAULT_STOREFRONT_FEATURES,
  DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
  resolveProductOfferPriceInr,
  type AjaxSearchPlacement,
  type ButtonCustomColorsConfig,
  type CartCustomColorsConfig,
  type CartItem,
  type CartWidgetPlacement,
  type CategoryPageConfig,
  type CmsPostPage,
  type ContactPageConfig,
  type CurrencyCode,
  type CustomShortcodeItem,
  type CustomerProfile,
  type EcommerceMenuPresetId,
  type FestivalRuntimeInfo,
  type FrontPageDesignConfig,
  type HomepageContent,
  type LogoCustomColorsConfig,
  type MenuItemConfig,
  type MultiSellerConfig,
  type PortalPathsConfig,
  type Product,
  type ProductDescriptionColorsConfig,
  type ProductPageColorOverrideConfig,
  type ReviewsSettingsConfig,
  type SavedSizeChartEntry,
  type SeoSuiteConfig,
  type ShippingMethodOption,
  type ShiprocketConfig,
  type StorefrontFeaturesConfig,
  type StorefrontShippingDisplayConfig,
  type ThemeTypographyAndColorConfig,
  type TypographySizesConfig,
  type UpiDirectConfig,
} from './lib/storeTypes.ts';
import {DEFAULT_PORTAL_PATHS} from './lib/oauthMeta.ts';
import {
  DEFAULT_BUTTON_COLORS_CONFIG,
  DEFAULT_CART_COLORS_CONFIG,
  DEFAULT_LOGO_COLORS_CONFIG,
  DEFAULT_PRODUCT_DESC_COLORS_CONFIG,
  DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
  DEFAULT_THEME_CONFIG,
  DEFAULT_TYPOGRAPHY_SIZES_CONFIG,
  DEFAULT_UPI_DIRECT_CONFIG,
  ensureContrastText,
  ensureGoogleFontsLoaded,
  isHexColorDark,
  isThemeFieldOverridden,
  resolveEffectiveColor,
  resolveFontStack,
} from './lib/themeAndBuilder.ts';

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
          'Carefully wrapped in cushioned archival boxes with fast national & international delivery.',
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
    body: 'Every bead and murti begins in traditional Himalayan forests or multi-generational Kumbakonam foundries. We partner directly with ethical collectors and master sthapatis so every sacred offering arrives genuine, unbleached, and respected.',
    secondaryBody:
      'Before dispatch, each order undergoes X-ray & botanical inspection and optional Vedic Prana-Pratishtha in Kashi according to your family Gotra.',
    founderNote: 'Direct from Kashi & Kumbakonam Workshops · Fast National & International Dispatch',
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
        'Ice-cool natural quartz clarity with zero glass bubbles. Live courier tracking and email notifications kept me informed at every step.',
    },
  ],
};

function normalizePathSegment(pathname: string): string {
  return pathname.toLowerCase().replace(/^\/+|\/+$/g, '');
}

function resolveUrlStateFromLocation(
  pathname: string,
  search: string,
): {
  page: ActiveRoute['page'];
  slug: string;
  accountMode: 'customer' | 'seller';
  reviewToken: string;
  orderNumber: string;
  matchedExact: boolean;
} {
  const path = pathname.toLowerCase();
  const seg = normalizePathSegment(path);
  const params = new URLSearchParams(search);
  const reviewToken = params.get('reviewToken') || '';
  const orderNumber = params.get('order') || '';

  if (!seg) {
    if (reviewToken) {
      return {page: 'account', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
    }
    return {page: 'home', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  if (seg === 'admin' || seg === 'wp-admin' || seg === 'login-admin') {
    return {page: 'admin', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  if (seg === 'seller-portal') {
    return {page: 'account', slug: '', accountMode: 'seller', reviewToken, orderNumber, matchedExact: true};
  }
  if (seg === 'vendors' || seg === 'sellers') {
    return {page: 'vendors', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  if (seg === 'cart' || seg === 'bag' || seg === 'basket') {
    return {page: 'cart', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  if (seg === 'checkout' || seg === 'pay') {
    return {page: 'checkout', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  if (seg === 'track' || seg === 'track-order' || seg === 'order-tracking') {
    return {page: 'track', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  if (seg === 'about' || seg === 'about-us') {
    return {page: 'about', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  if (seg === 'contact' || seg === 'contact-us') {
    return {page: 'contact', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  if (seg === 'policies' || seg === 'policy' || seg === 'privacy-policy' || seg === 'terms' || seg === 'refund-policy') {
    return {page: 'policies', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  if (path.startsWith('/vendor/') || path.startsWith('/store/')) {
    return {
      page: 'vendor_store',
      slug: path.replace(/^\/(?:vendor|store)\//, '').replace(/\/+$/, ''),
      accountMode: 'customer',
      reviewToken,
      orderNumber,
      matchedExact: true,
    };
  }
  if (seg === 'account') {
    return {page: 'account', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  if (path.startsWith('/product/')) {
    return {
      page: 'product',
      slug: path.replace(/^\/product\//, '').replace(/\/+$/, ''),
      accountMode: 'customer',
      reviewToken,
      orderNumber,
      matchedExact: true,
    };
  }
  if (path.startsWith('/category/')) {
    return {
      page: 'category',
      slug: path.replace(/^\/category\//, '').replace(/\/+$/, ''),
      accountMode: 'customer',
      reviewToken,
      orderNumber,
      matchedExact: true,
    };
  }
  if (path.startsWith('/page/')) {
    return {
      page: 'page',
      slug: path.replace(/^\/page\//, '').replace(/\/+$/, ''),
      accountMode: 'customer',
      reviewToken,
      orderNumber,
      matchedExact: true,
    };
  }
  if (reviewToken) {
    return {page: 'account', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: true};
  }
  return {page: 'home', slug: '', accountMode: 'customer', reviewToken, orderNumber, matchedExact: false};
}

function resolveInitialUrlState() {
  if (typeof window === 'undefined') {
    return {
      page: 'home' as ActiveRoute['page'],
      slug: '',
      accountMode: 'customer' as 'customer' | 'seller',
      reviewToken: '',
      orderNumber: '',
      matchedExact: true,
    };
  }
  return resolveUrlStateFromLocation(window.location.pathname, window.location.search);
}

export default function App() {
  const initialUrl = resolveInitialUrlState();

  const [websiteName, setWebsiteName] = useState<string>('Advitya Sanatani Store');
  const [websiteTagline, setWebsiteTagline] = useState<string>('Sacred Relics & Brass');
  const [headerPreset, setHeaderPreset] = useState<EcommerceMenuPresetId>('sanctum_classic');
  const [menuStyleId, setMenuStyleId] = useState<number>(1);
  const [sideMenuStyleId, setSideMenuStyleId] = useState<number>(1);
  const [desktopSideMenuEnabled, setDesktopSideMenuEnabled] = useState<boolean>(false);
  const [desktopSideMenuPosition, setDesktopSideMenuPosition] = useState<'left' | 'right'>('left');
  const [ajaxSearchStyleId, setAjaxSearchStyleId] = useState<number>(1);
  const [ajaxSearchDesktopPlacement, setAjaxSearchDesktopPlacement] =
    useState<AjaxSearchPlacement>('header_inline');
  const [ajaxSearchMobilePlacement, setAjaxSearchMobilePlacement] =
    useState<AjaxSearchPlacement>('header_inline');
  const [cartWidgetStyleId, setCartWidgetStyleId] = useState<number>(1);
  const [cartDesktopPlacement, setCartDesktopPlacement] =
    useState<CartWidgetPlacement>('header_right');
  const [cartMobilePlacement, setCartMobilePlacement] =
    useState<CartWidgetPlacement>('header_right');
  const [buttonStyleId, setButtonStyleId] = useState<number>(1);
  const [buttonColors, setButtonColors] = useState<ButtonCustomColorsConfig>(
    DEFAULT_BUTTON_COLORS_CONFIG,
  );
  const [productPageStyleId, setProductPageStyleId] = useState<number>(1);
  const [productReviewStyleId, setProductReviewStyleId] = useState<number>(1);
  const [productDescriptionStyleId, setProductDescriptionStyleId] = useState<number>(1);
  const [productPageColors, setProductPageColors] = useState<ProductPageColorOverrideConfig>(
    DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
  );
  const [productDescriptionColors, setProductDescriptionColors] =
    useState<ProductDescriptionColorsConfig>(DEFAULT_PRODUCT_DESC_COLORS_CONFIG);
  const [cartColors, setCartColors] = useState<CartCustomColorsConfig>(DEFAULT_CART_COLORS_CONFIG);
  const [logoColors, setLogoColors] = useState<LogoCustomColorsConfig>(DEFAULT_LOGO_COLORS_CONFIG);
  const [typographySizes, setTypographySizes] = useState<TypographySizesConfig>(
    DEFAULT_TYPOGRAPHY_SIZES_CONFIG,
  );
  const [savedSizeCharts, setSavedSizeCharts] = useState<SavedSizeChartEntry[]>([]);
  const [upiDirectConfig, setUpiDirectConfig] = useState<UpiDirectConfig>(
    DEFAULT_UPI_DIRECT_CONFIG,
  );
  const [globalShowAddToCart, setGlobalShowAddToCart] = useState<boolean>(true);
  const [globalShowBuyNow, setGlobalShowBuyNow] = useState<boolean>(true);
  const [storefrontFeatures, setStorefrontFeatures] = useState<StorefrontFeaturesConfig>(
    DEFAULT_STOREFRONT_FEATURES,
  );
  const [theme, setTheme] = useState<ThemeTypographyAndColorConfig>(DEFAULT_THEME_CONFIG);
  const [products, setProducts] = useState<Product[]>([]);
  const [homepage, setHomepage] = useState<HomepageContent>(FALLBACK_HOMEPAGE_CONTENT);
  const [seoConfig, setSeoConfig] = useState<SeoSuiteConfig>({});
  const [loginPanels, setLoginPanels] = useState<LoginPanelsConfig>(DEFAULT_LOGIN_PANELS_CONFIG);
  const [cartPageConfig, setCartPageConfig] = useState<CartPageConfig>(DEFAULT_CART_PAGE_CONFIG);
  const [checkoutPageConfig, setCheckoutPageConfig] = useState<CheckoutPageConfig>(
    DEFAULT_CHECKOUT_PAGE_CONFIG,
  );
  const [siteUrl, setSiteUrl] = useState<string>('');
  const [menuItems, setMenuItems] = useState<MenuItemConfig[]>(FALLBACK_MENU_ITEMS);
  const [supportEmail, setSupportEmail] = useState<string>('orders@advityasanatani.in');
  const [supportPhone, setSupportPhone] = useState<string>('');
  const [shiprocketCfg, setShiprocketCfg] = useState<ShiprocketConfig | null>(null);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethodOption[]>(
    DEFAULT_SHIPPING_METHODS,
  );
  const [frontPageDesign, setFrontPageDesign] = useState<FrontPageDesignConfig>(
    DEFAULT_FRONT_PAGE_DESIGN,
  );
  const [categoryPageStyleId, setCategoryPageStyleId] = useState<number>(71);
  const [categoryPageConfig, setCategoryPageConfig] = useState<CategoryPageConfig>(
    DEFAULT_CATEGORY_PAGE_CONFIG,
  );
  const [contactPageStyleId, setContactPageStyleId] = useState<number>(1);
  const [contactPageConfig, setContactPageConfig] = useState<ContactPageConfig>(
    DEFAULT_CONTACT_PAGE_CONFIG,
  );
  const [defaultPageStyleId, setDefaultPageStyleId] = useState<number>(1);
  const [defaultPostStyleId, setDefaultPostStyleId] = useState<number>(2);
  const [storefrontShipping, setStorefrontShipping] = useState<StorefrontShippingDisplayConfig>(
    DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
  );
  const [reviewsConfig, setReviewsConfig] = useState<ReviewsSettingsConfig>({
    enabled: true,
    verifiedBuyersOnly: false,
    requireAdminApproval: true,
    questionsEnabled: true,
  });
  const [geolocationEnabled, setGeolocationEnabled] = useState<boolean>(true);
  const [geoInfo, setGeoInfo] = useState<{
    country: string;
    state: string;
    detectedFrom?: string;
  } | null>(null);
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
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [enabledCurrencies, setEnabledCurrencies] = useState<CurrencyCode[]>([
    'INR',
    'USD',
    'EUR',
    'GBP',
  ]);
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(DEFAULT_CURRENCY_CONFIG.rates);
  const [language, setLanguage] = useState<string>('en');
  const [gateways, setGateways] = useState<PublicGatewayOption[]>([]);
  const [multiSellerConfig, setMultiSellerConfig] = useState<MultiSellerConfig | null>(null);
  const [portalPaths, setPortalPaths] = useState<PortalPathsConfig>(DEFAULT_PORTAL_PATHS);

  const [activePage, setActivePage] = useState<ActiveRoute['page']>(initialUrl.page);
  const [accountPortalMode, setAccountPortalMode] = useState<'customer' | 'seller'>(
    initialUrl.accountMode,
  );
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>(
    initialUrl.page === 'category' ? initialUrl.slug || 'all' : 'all',
  );
  const [activeProductSlug, setActiveProductSlug] = useState<string>(
    initialUrl.page === 'product' ? initialUrl.slug : 'nirakar-zero-mukhi-rudraksha',
  );
  const [activeCmsSlug, setActiveCmsSlug] = useState<string>(
    initialUrl.page === 'page' ? initialUrl.slug || 'journal' : 'journal',
  );
  const [activeVendorSlug, setActiveVendorSlug] = useState<string>(
    initialUrl.page === 'vendor_store' ? initialUrl.slug : '',
  );
  const [reviewToken] = useState<string>(initialUrl.reviewToken);
  const [reviewOrderNumber] = useState<string>(initialUrl.orderNumber);
  const [permalinkMatchedOnce, setPermalinkMatchedOnce] = useState<boolean>(false);

  const [customerToken, setCustomerToken] = useState<string>('');
  const [customerUser, setCustomerUser] = useState<CustomerProfile | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('advitya_cart_items_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed as CartItem[];
        }
      } catch {
        // Ignore storage read issues
      }
    }
    return [
      {
        productId: 'prod-nirakar-zero-mukhi',
        variantId: 'var-unenergized',
        quantity: 1,
      },
    ];
  });
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('advitya_cart_items_v1', JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota issues
    }
  }, [cartItems]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cartToast, setCartToast] = useState('');

  // Keep <title> and social meta tags dynamically linked to Website Name
  useEffect(() => {
    const cleanTag = websiteTagline.trim();
    const titleStr = cleanTag ? `${websiteName} — ${cleanTag}` : websiteName;
    document.title = titleStr;
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', titleStr);
  }, [websiteName, websiteTagline]);

  useEffect(() => {
    ensureGoogleFontsLoaded([
      theme.h1Font,
      theme.h2Font,
      theme.bodyFont,
      homepage.brandLogoStyle?.titleFont,
      homepage.brandLogoStyle?.subtextFont,
    ]);
  }, [
    theme.h1Font,
    theme.h2Font,
    theme.bodyFont,
    homepage.brandLogoStyle?.titleFont,
    homepage.brandLogoStyle?.subtextFont,
  ]);

  const loadStoreData = useCallback(async () => {
    try {
      const cb = Date.now();
      const [prodRes, cfgRes] = await Promise.all([
        fetch(`/api/products?_cb=${cb}`, {cache: 'no-store'}),
        fetch(`/api/storefront/config?_cb=${cb}`, {cache: 'no-store'}),
      ]);
      if (prodRes.ok) {
        const data = (await prodRes.json()) as {products: Product[]};
        setProducts(data.products);
      }
      if (cfgRes.ok) {
        const cfg = (await cfgRes.json()) as {
          siteUrl?: string;
          seo?: SeoSuiteConfig;
          websiteName?: string;
          websiteTagline?: string;
          headerPreset?: EcommerceMenuPresetId;
          menuStyleId?: number;
          sideMenuStyleId?: number;
          desktopSideMenuEnabled?: boolean;
          desktopSideMenuPosition?: 'left' | 'right';
          storeThemePresetId?: number;
          frontPageDesign?: FrontPageDesignConfig;
          categoryPageStyleId?: number;
          categoryPageConfig?: CategoryPageConfig;
          contactPageStyleId?: number;
          contactPageConfig?: ContactPageConfig;
          defaultPageStyleId?: number;
          defaultPostStyleId?: number;
          storefrontShipping?: StorefrontShippingDisplayConfig;
          ajaxSearchStyleId?: number;
          ajaxSearchDesktopPlacement?: AjaxSearchPlacement;
          ajaxSearchMobilePlacement?: AjaxSearchPlacement;
          cartWidgetStyleId?: number;
          cartDesktopPlacement?: CartWidgetPlacement;
          cartMobilePlacement?: CartWidgetPlacement;
          buttonStyleId?: number;
          buttonColors?: ButtonCustomColorsConfig;
          productPageStyleId?: number;
          productReviewStyleId?: number;
          productDescriptionStyleId?: number;
          productPageColors?: ProductPageColorOverrideConfig;
          productDescriptionColors?: ProductDescriptionColorsConfig;
          cartColors?: CartCustomColorsConfig;
          logoColors?: LogoCustomColorsConfig;
          typographySizes?: TypographySizesConfig;
          savedSizeCharts?: SavedSizeChartEntry[];
          customShortcodes?: CustomShortcodeItem[];
          upiDirectConfig?: UpiDirectConfig;
          globalShowAddToCart?: boolean;
          globalShowBuyNow?: boolean;
          storefrontFeatures?: Partial<StorefrontFeaturesConfig>;
          theme?: ThemeTypographyAndColorConfig;
          geolocationEnabled?: boolean;
          currency?: {
            defaultCurrency: CurrencyCode;
            enabledCurrencies?: CurrencyCode[];
            rates: Record<CurrencyCode, number>;
            defaultLanguage?: string;
          };
          gateways?: PublicGatewayOption[];
          shiprocket?: ShiprocketConfig;
          shippingMethods?: ShippingMethodOption[];
          homepage?: HomepageContent;
          menu?: MenuItemConfig[];
          reviews?: ReviewsSettingsConfig;
          multiSeller?: MultiSellerConfig;
          portalPaths?: PortalPathsConfig;
          supportEmail?: string;
          supportPhone?: string;
          festival?: FestivalRuntimeInfo;
          loginPanels?: LoginPanelsConfig;
          cartPageConfig?: CartPageConfig;
          checkoutPageConfig?: CheckoutPageConfig;
        };
        if (typeof cfg.siteUrl === 'string') {
          setSiteUrl(cfg.siteUrl);
        }
        if (cfg.seo && typeof cfg.seo === 'object') {
          setSeoConfig(cfg.seo);
        }
        if (cfg.loginPanels && typeof cfg.loginPanels === 'object') {
          setLoginPanels(cfg.loginPanels);
        }
        if (cfg.cartPageConfig && typeof cfg.cartPageConfig === 'object') {
          setCartPageConfig(cfg.cartPageConfig);
        }
        if (cfg.checkoutPageConfig && typeof cfg.checkoutPageConfig === 'object') {
          setCheckoutPageConfig(cfg.checkoutPageConfig);
        }
        if (typeof cfg.websiteName === 'string' && cfg.websiteName.trim()) {
          setWebsiteName(cfg.websiteName);
        }
        if (typeof cfg.websiteTagline === 'string') {
          setWebsiteTagline(cfg.websiteTagline);
        }
        if (cfg.headerPreset) setHeaderPreset(cfg.headerPreset);
        if (typeof cfg.menuStyleId === 'number') setMenuStyleId(cfg.menuStyleId);
        if (typeof cfg.sideMenuStyleId === 'number') setSideMenuStyleId(cfg.sideMenuStyleId);
        if (typeof cfg.desktopSideMenuEnabled === 'boolean') {
          setDesktopSideMenuEnabled(cfg.desktopSideMenuEnabled);
        }
        if (cfg.desktopSideMenuPosition === 'right' || cfg.desktopSideMenuPosition === 'left') {
          setDesktopSideMenuPosition(cfg.desktopSideMenuPosition);
        }
        if (typeof cfg.ajaxSearchStyleId === 'number') setAjaxSearchStyleId(cfg.ajaxSearchStyleId);
        if (cfg.ajaxSearchDesktopPlacement) {
          setAjaxSearchDesktopPlacement(cfg.ajaxSearchDesktopPlacement);
        }
        if (cfg.ajaxSearchMobilePlacement) {
          setAjaxSearchMobilePlacement(cfg.ajaxSearchMobilePlacement);
        }
        if (typeof cfg.cartWidgetStyleId === 'number') setCartWidgetStyleId(cfg.cartWidgetStyleId);
        if (cfg.cartDesktopPlacement) setCartDesktopPlacement(cfg.cartDesktopPlacement);
        if (cfg.cartMobilePlacement) setCartMobilePlacement(cfg.cartMobilePlacement);
        if (typeof cfg.buttonStyleId === 'number') setButtonStyleId(cfg.buttonStyleId);
        if (cfg.buttonColors) {
          setButtonColors({...DEFAULT_BUTTON_COLORS_CONFIG, ...cfg.buttonColors});
        }
        if (typeof cfg.productPageStyleId === 'number') setProductPageStyleId(cfg.productPageStyleId);
        if (typeof cfg.productReviewStyleId === 'number') {
          setProductReviewStyleId(cfg.productReviewStyleId);
        }
        if (typeof cfg.productDescriptionStyleId === 'number') {
          setProductDescriptionStyleId(cfg.productDescriptionStyleId);
        }
        if (cfg.productPageColors) {
          setProductPageColors({...DEFAULT_PRODUCT_PAGE_COLORS_CONFIG, ...cfg.productPageColors});
        }
        if (cfg.productDescriptionColors) {
          setProductDescriptionColors({
            ...DEFAULT_PRODUCT_DESC_COLORS_CONFIG,
            ...cfg.productDescriptionColors,
          });
        }
        if (cfg.cartColors) {
          setCartColors({...DEFAULT_CART_COLORS_CONFIG, ...cfg.cartColors});
        }
        if (cfg.logoColors) {
          setLogoColors({...DEFAULT_LOGO_COLORS_CONFIG, ...cfg.logoColors});
        }
        if (cfg.typographySizes) {
          setTypographySizes({...DEFAULT_TYPOGRAPHY_SIZES_CONFIG, ...cfg.typographySizes});
        }
        if (Array.isArray(cfg.savedSizeCharts)) {
          setSavedSizeCharts(cfg.savedSizeCharts);
        }
        if (Array.isArray(cfg.customShortcodes)) {
          setRuntimeCustomShortcodes(cfg.customShortcodes);
        }
        if (cfg.upiDirectConfig) {
          setUpiDirectConfig({...DEFAULT_UPI_DIRECT_CONFIG, ...cfg.upiDirectConfig});
        }
        if (typeof cfg.globalShowAddToCart === 'boolean') {
          setGlobalShowAddToCart(cfg.globalShowAddToCart);
        }
        if (typeof cfg.globalShowBuyNow === 'boolean') {
          setGlobalShowBuyNow(cfg.globalShowBuyNow);
        }
        if (cfg.storefrontFeatures) {
          setStorefrontFeatures({...DEFAULT_STOREFRONT_FEATURES, ...cfg.storefrontFeatures});
        }
        if (cfg.theme) setTheme({...DEFAULT_THEME_CONFIG, ...cfg.theme});
        if (typeof cfg.geolocationEnabled === 'boolean') {
          setGeolocationEnabled(cfg.geolocationEnabled);
        }
        if (cfg.currency) {
          setRates(cfg.currency.rates);
          const allowed =
            cfg.currency.enabledCurrencies && cfg.currency.enabledCurrencies.length > 0
              ? cfg.currency.enabledCurrencies
              : (['INR', 'USD', 'EUR', 'GBP'] as CurrencyCode[]);
          setEnabledCurrencies(allowed);
          setCurrency((prev) =>
            allowed.includes(prev) ? prev : cfg.currency!.defaultCurrency || allowed[0] || 'INR',
          );
          if (cfg.currency.defaultLanguage) {
            setLanguage((prev) => prev || cfg.currency!.defaultLanguage!);
          }
        }
        if (cfg.gateways) setGateways(cfg.gateways);
        if (cfg.shiprocket) setShiprocketCfg(cfg.shiprocket);
        if (cfg.shippingMethods && cfg.shippingMethods.length > 0) {
          setShippingMethods(cfg.shippingMethods);
        }
        if (cfg.frontPageDesign) {
          setFrontPageDesign({...DEFAULT_FRONT_PAGE_DESIGN, ...cfg.frontPageDesign});
        }
        if (typeof cfg.categoryPageStyleId === 'number') {
          setCategoryPageStyleId(cfg.categoryPageStyleId);
        }
        if (cfg.categoryPageConfig) {
          setCategoryPageConfig({
            ...DEFAULT_CATEGORY_PAGE_CONFIG,
            ...cfg.categoryPageConfig,
          });
        }
        if (typeof cfg.contactPageStyleId === 'number') {
          setContactPageStyleId(cfg.contactPageStyleId);
        }
        if (cfg.contactPageConfig) {
          setContactPageConfig({
            ...DEFAULT_CONTACT_PAGE_CONFIG,
            ...cfg.contactPageConfig,
          });
        }
        if (typeof cfg.defaultPageStyleId === 'number') {
          setDefaultPageStyleId(cfg.defaultPageStyleId);
        }
        if (typeof cfg.defaultPostStyleId === 'number') {
          setDefaultPostStyleId(cfg.defaultPostStyleId);
        }
        if (cfg.storefrontShipping) {
          setStorefrontShipping({
            ...DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
            ...cfg.storefrontShipping,
          });
        }
        if (cfg.homepage) setHomepage(cfg.homepage);
        if (cfg.menu && cfg.menu.length > 0) setMenuItems(cfg.menu);
        if (cfg.reviews) setReviewsConfig(cfg.reviews);
        if (cfg.multiSeller) setMultiSellerConfig(cfg.multiSeller);
        if (cfg.portalPaths) {
          setPortalPaths(cfg.portalPaths);
          if (typeof window !== 'undefined') {
            const seg = normalizePathSegment(window.location.pathname);
            if (seg === cfg.portalPaths.adminLoginPath.toLowerCase()) {
              setActivePage('admin');
            } else if (seg === cfg.portalPaths.vendorPortalPath.toLowerCase()) {
              setAccountPortalMode('seller');
              setActivePage('account');
            } else if (seg === cfg.portalPaths.customerLoginPath.toLowerCase()) {
              setAccountPortalMode('customer');
              setActivePage('account');
            }
          }
        }
        if (cfg.supportEmail) setSupportEmail(cfg.supportEmail);
        if (cfg.supportPhone) setSupportPhone(cfg.supportPhone);
        if (cfg.festival) setFestival(cfg.festival);
      }
    } catch {
      // Fallbacks already seeded
    }
  }, []);

  useEffect(() => {
    void loadStoreData();
    ensureGoogleTranslateMounted();
  }, [loadStoreData]);

  // Restore customer session automatically from 1-week / 1-month persistent browser cookie
  useEffect(() => {
    fetch('/api/auth/session', {credentials: 'include'})
      .then((r) => (r.ok ? r.json() : null))
      .then((data: {authenticated?: boolean; token?: string; user?: CustomerProfile} | null) => {
        if (data?.authenticated && data.token && data.user) {
          setCustomerToken(data.token);
          setCustomerUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  // Geolocation auto-detect when enabled in Admin
  useEffect(() => {
    if (!geolocationEnabled) {
      setGeoInfo(null);
      return;
    }
    fetch('/api/geolocation')
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            enabled?: boolean;
            country?: string;
            state?: string;
            currency?: CurrencyCode;
            detectedFrom?: string;
          } | null,
        ) => {
          if (data?.enabled && data.country) {
            setGeoInfo({
              country: data.country,
              state: data.state || '',
              detectedFrom: data.detectedFrom,
            });
            if (data.currency && enabledCurrencies.includes(data.currency)) {
              setCurrency(data.currency);
            }
          }
        },
      )
      .catch(() => {});
  }, [geolocationEnabled, enabledCurrencies]);

  // Resolve custom permalinks & custom portal slugs for products, categories & CMS pages on load
  useEffect(() => {
    if (typeof window === 'undefined' || permalinkMatchedOnce || products.length === 0) return;
    const currentSeg = normalizePathSegment(window.location.pathname);
    const adminSlug = (portalPaths.adminLoginPath || 'login-admin').toLowerCase();
    const vendorSlug = (portalPaths.vendorPortalPath || 'seller-portal').toLowerCase();
    const customerSlug = (portalPaths.customerLoginPath || 'account').toLowerCase();

    if (currentSeg === adminSlug) {
      setActivePage('admin');
      setPermalinkMatchedOnce(true);
      return;
    }
    if (currentSeg === vendorSlug) {
      setAccountPortalMode('seller');
      setActivePage('account');
      setPermalinkMatchedOnce(true);
      return;
    }
    if (currentSeg === customerSlug) {
      setAccountPortalMode('customer');
      setActivePage('account');
      setPermalinkMatchedOnce(true);
      return;
    }

    if (
      !currentSeg ||
      currentSeg === 'admin' ||
      currentSeg === 'wp-admin' ||
      currentSeg === 'login-admin' ||
      currentSeg === 'account' ||
      currentSeg === 'seller-portal' ||
      currentSeg === 'vendors' ||
      currentSeg === 'sellers' ||
      currentSeg === 'cart' ||
      currentSeg === 'bag' ||
      currentSeg === 'basket' ||
      currentSeg === 'checkout' ||
      currentSeg === 'pay' ||
      currentSeg === 'track' ||
      currentSeg === 'track-order' ||
      currentSeg === 'order-tracking' ||
      currentSeg === 'about' ||
      currentSeg === 'about-us' ||
      currentSeg === 'contact' ||
      currentSeg === 'contact-us' ||
      currentSeg === 'policies' ||
      currentSeg === 'policy' ||
      currentSeg === 'privacy-policy' ||
      currentSeg === 'terms' ||
      currentSeg === 'refund-policy' ||
      currentSeg.startsWith('vendor/') ||
      currentSeg.startsWith('store/') ||
      currentSeg.startsWith('product/') ||
      currentSeg.startsWith('category/') ||
      currentSeg.startsWith('page/')
    ) {
      setPermalinkMatchedOnce(true);
      return;
    }

    const matchedProd = products.find(
      (p) =>
        normalizePathSegment(p.customPermalink || '') === currentSeg ||
        p.slug.toLowerCase() === currentSeg,
    );
    if (matchedProd) {
      setActiveProductSlug(matchedProd.slug);
      setActivePage('product');
      setPermalinkMatchedOnce(true);
      return;
    }

    const matchedCat = homepage.categories.find(
      (c) =>
        normalizePathSegment(c.customPermalink || '') === currentSeg ||
        c.slug.toLowerCase() === currentSeg,
    );
    if (matchedCat) {
      setActiveCategorySlug(matchedCat.slug);
      setActivePage('category');
      setPermalinkMatchedOnce(true);
      return;
    }

    fetch('/api/pages')
      .then((r) => (r.ok ? r.json() : {pages: []}))
      .then((d: {pages?: CmsPostPage[]}) => {
        const matchedPage = (d.pages || []).find(
          (pg) =>
            normalizePathSegment(pg.customPermalink || '') === currentSeg ||
            pg.slug.toLowerCase() === currentSeg,
        );
        if (matchedPage) {
          setActiveCmsSlug(matchedPage.slug);
          setActivePage('page');
        }
      })
      .catch(() => {})
      .finally(() => setPermalinkMatchedOnce(true));
  }, [products, homepage.categories, portalPaths, permalinkMatchedOnce]);

  // Handle browser Back / Forward navigation cleanly across all pages
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const next = resolveUrlStateFromLocation(window.location.pathname, window.location.search);
      const seg = normalizePathSegment(window.location.pathname);
      const adminSlug = (portalPaths.adminLoginPath || 'login-admin').toLowerCase();
      const vendorSlug = (portalPaths.vendorPortalPath || 'seller-portal').toLowerCase();
      const customerSlug = (portalPaths.customerLoginPath || 'account').toLowerCase();
      if (seg === adminSlug) {
        setActivePage('admin');
        return;
      }
      if (seg === vendorSlug) {
        setAccountPortalMode('seller');
        setActivePage('account');
        return;
      }
      if (seg === customerSlug) {
        setAccountPortalMode('customer');
        setActivePage('account');
        return;
      }
      if (next.page === 'category') setActiveCategorySlug(next.slug || 'all');
      if (next.page === 'product') setActiveProductSlug(next.slug);
      if (next.page === 'page') setActiveCmsSlug(next.slug || 'journal');
      if (next.page === 'vendor_store') setActiveVendorSlug(next.slug || '');
      if (next.page === 'account') setAccountPortalMode(next.accountMode);
      setActivePage(next.page);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [portalPaths]);

  // Keep browser URL synced for EVERY page so refreshing never redirects away
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentSeg = normalizePathSegment(window.location.pathname);
    const adminSlug = (portalPaths.adminLoginPath || 'login-admin').toLowerCase();
    const vendorSlug = (portalPaths.vendorPortalPath || 'seller-portal').toLowerCase();
    const customerSlug = (portalPaths.customerLoginPath || 'account').toLowerCase();

    const syncPath = (targetPath: string, preserveSearch = false) => {
      const normalizedTarget = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
      const nextUrl = preserveSearch ? `${normalizedTarget}${window.location.search}` : normalizedTarget;
      const curFull = preserveSearch
        ? `${window.location.pathname}${window.location.search}`
        : window.location.pathname;
      if (curFull.toLowerCase() !== nextUrl.toLowerCase()) {
        window.history.pushState({}, '', nextUrl);
      }
    };

    if (activePage === 'admin') {
      if (currentSeg !== adminSlug) syncPath(`/${adminSlug}`, true);
      return;
    }

    if (activePage === 'account') {
      const targetSlug = accountPortalMode === 'seller' ? vendorSlug : customerSlug;
      if (currentSeg !== targetSlug && !window.location.search.includes('reviewToken=')) {
        syncPath(`/${targetSlug}`);
      }
      return;
    }

    if (activePage === 'product') {
      const prodObj = products.find(
        (p) =>
          p.slug === activeProductSlug ||
          normalizePathSegment(p.customPermalink || '') === normalizePathSegment(activeProductSlug),
      );
      if (prodObj) {
        const targetPath = prodObj.customPermalink?.trim()
          ? `/${normalizePathSegment(prodObj.customPermalink)}`
          : `/product/${prodObj.slug}`;
        syncPath(targetPath);
      }
      return;
    }

    if (activePage === 'category') {
      const catObj = homepage.categories.find(
        (c) =>
          c.slug === activeCategorySlug ||
          normalizePathSegment(c.customPermalink || '') === normalizePathSegment(activeCategorySlug),
      );
      const targetPath = catObj?.customPermalink?.trim()
        ? `/${normalizePathSegment(catObj.customPermalink)}`
        : `/category/${activeCategorySlug || 'all'}`;
      syncPath(targetPath);
      return;
    }

    if (activePage === 'cart') {
      syncPath('/cart');
      return;
    }

    if (activePage === 'checkout') {
      syncPath('/checkout');
      return;
    }

    if (activePage === 'track') {
      syncPath('/track');
      return;
    }

    if (activePage === 'about') {
      syncPath('/about');
      return;
    }

    if (activePage === 'contact') {
      syncPath('/contact');
      return;
    }

    if (activePage === 'policies') {
      syncPath('/policies');
      return;
    }

    if (activePage === 'vendors') {
      syncPath('/vendors');
      return;
    }

    if (activePage === 'vendor_store') {
      syncPath(`/vendor/${activeVendorSlug}`);
      return;
    }

    if (activePage === 'page') {
      syncPath(`/page/${activeCmsSlug || 'journal'}`);
      return;
    }

    // Do not wipe an unrecognized custom permalink path until permalink resolution finishes
    if (activePage === 'home') {
      if (!permalinkMatchedOnce && !initialUrl.matchedExact) return;
      if (window.location.pathname !== '/' || window.location.search || window.location.hash) {
        window.history.pushState({}, '', '/');
      }
    }
  }, [
    activePage,
    accountPortalMode,
    portalPaths,
    activeProductSlug,
    activeCategorySlug,
    activeVendorSlug,
    activeCmsSlug,
    products,
    homepage.categories,
    permalinkMatchedOnce,
    initialUrl.matchedExact,
  ]);

  function handleNavigateRoute(next: ActiveRoute) {
    if (next.page === 'category') {
      setActiveCategorySlug(next.slug || 'all');
    } else if (next.page === 'product') {
      setActiveProductSlug(next.slug);
    } else if (next.page === 'page') {
      setActiveCmsSlug(next.slug || 'journal');
    } else if (next.page === 'vendor_store') {
      setActiveVendorSlug(next.slug || '');
    } else if (next.page === 'vendors') {
      setActiveVendorSlug('');
    } else if (next.page === 'account') {
      setAccountPortalMode(next.mode === 'seller' ? 'seller' : 'customer');
    } else if (next.page === 'home' && typeof window !== 'undefined') {
      if (window.location.pathname !== '/' || window.location.search || window.location.hash) {
        window.history.pushState({}, '', '/');
      }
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
    selectedOptions?: Record<string, string>,
    customVariantLabel?: string,
  ) {
    const enabledVariants = product.variants.filter((v) => v.enabled !== false);
    const resolvedVariantId =
      variantId || enabledVariants[0]?.id || product.variants[0]?.id || 'var-standard';
    const normalizedLabel = (customVariantLabel || '').trim();
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.productId === product.id &&
          item.variantId === resolvedVariantId &&
          (item.customVariantLabel || '') === normalizedLabel,
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + quantity,
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: resolvedVariantId,
          quantity,
          ...(selectedOptions && Object.keys(selectedOptions).length > 0 ? {selectedOptions} : {}),
          ...(normalizedLabel ? {customVariantLabel: normalizedLabel} : {}),
        },
      ];
    });

    if (openCheckout) {
      setDrawerOpen(false);
      setActivePage('checkout');
      window.scrollTo({top: 0, behavior: 'smooth'});
    } else {
      setCartToast(`Added "${product.name}" to your bag`);
      window.setTimeout(() => setCartToast(''), 2600);
      setDrawerOpen(true);
    }
  }

  function handleUpdateQty(
    productId: string,
    variantId: string,
    delta: number,
    customVariantLabel?: string,
  ) {
    const targetLabel = (customVariantLabel || '').trim();
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId &&
          item.variantId === variantId &&
          (item.customVariantLabel || '') === targetLabel
            ? {...item, quantity: item.quantity + delta}
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function handleRemoveItem(productId: string, variantId: string, customVariantLabel?: string) {
    const targetLabel = (customVariantLabel || '').trim();
    setCartItems((prev) =>
      prev.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.variantId === variantId &&
            (item.customVariantLabel || '') === targetLabel
          ),
      ),
    );
  }

  const totalBagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalBagSubtotal = cartItems.reduce((sum, item) => {
    const prod = products.find((p) => p.id === item.productId);
    if (!prod) return sum;
    const variant = prod.variants.find((v) => v.id === item.variantId) || prod.variants[0];
    const mainTotal = Math.max(1, prod.salePrice + (variant?.priceDelta || 0)) * item.quantity;
    const offersTotal = (prod.productOffers || []).reduce((offerSum, offer) => {
      const offerProd = products.find((p) => p.id === offer.offerProductId);
      if (!offerProd) return offerSum;
      return offerSum + resolveProductOfferPriceInr(offer, offerProd, currency, rates) * item.quantity;
    }, 0);
    return sum + mainTotal + offersTotal;
  }, 0);
  const selectedProduct =
    products.find(
      (p) =>
        p.slug === activeProductSlug ||
        (p.customPermalink &&
          normalizePathSegment(p.customPermalink) === normalizePathSegment(activeProductSlug)),
    ) ||
    products[0] ||
    null;
  const relatedProducts = selectedProduct
    ? products.filter((p) => p.id !== selectedProduct.id)
    : [];

  // Dynamic SEO, Verification Meta Tags (Google/Bing/Yahoo/Yandex), Canonical, Hreflang & JSON-LD
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!content) {
        if (el) el.remove();
        return;
      }
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = content;
    };
    const setLink = (rel: string, href: string, hreflang?: string) => {
      const sel = hreflang
        ? `link[rel="${rel}"][hreflang="${hreflang}"]`
        : `link[rel="${rel}"]:not([hreflang])`;
      let el = document.querySelector(sel) as HTMLLinkElement | null;
      if (!href) {
        if (el) el.remove();
        return;
      }
      if (!el) {
        el = document.createElement('link');
        el.rel = rel;
        if (hreflang) el.hreflang = hreflang;
        document.head.appendChild(el);
      }
      el.href = href;
    };

    const origin = (siteUrl || window.location.origin).replace(/\/+$/, '');
    const canonicalUrl = `${origin}${window.location.pathname}`;
    const defaultTitle =
      seoConfig.defaultMetaTitle?.trim() ||
      (websiteTagline.trim() ? `${websiteName} — ${websiteTagline.trim()}` : websiteName);
    const defaultDesc =
      seoConfig.defaultMetaDescription?.trim() ||
      'Handcrafted spiritual brass idols, lab-certified Nepali Rudraksha beads, and sacred temple artifacts.';

    let pageTitle = defaultTitle;
    let pageDesc = defaultDesc;
    let ogImg = seoConfig.ogImageUrl?.trim() || '';

    if (activePage === 'product' && selectedProduct) {
      pageTitle = selectedProduct.seoMetaTitle?.trim() || `${selectedProduct.name} | ${websiteName}`;
      pageDesc =
        selectedProduct.seoMetaDescription?.trim() ||
        selectedProduct.shortDescription?.trim() ||
        defaultDesc;
      ogImg = selectedProduct.imageUrl || ogImg;
    } else if (activePage === 'category') {
      const catObj = homepage.categories.find((c) => c.slug === activeCategorySlug);
      if (catObj) {
        pageTitle = `${catObj.name} | ${websiteName}`;
        pageDesc = catObj.subtitle?.trim() || defaultDesc;
        ogImg = catObj.imageUrl || ogImg;
      }
    }

    const absImg =
      ogImg && /^https?:\/\//i.test(ogImg)
        ? ogImg
        : ogImg
          ? `${origin}${ogImg.startsWith('/') ? '' : '/'}${ogImg}`
          : '';

    document.title = pageTitle;
    setMeta('name', 'description', pageDesc);
    setMeta('name', 'keywords', seoConfig.defaultKeywords || '');
    setMeta('property', 'og:title', pageTitle);
    setMeta('property', 'og:description', pageDesc);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:site_name', seoConfig.organizationName || websiteName);
    setMeta('property', 'og:type', activePage === 'product' ? 'product' : 'website');
    setMeta('property', 'og:image', absImg);
    setMeta('name', 'twitter:title', pageTitle);
    setMeta('name', 'twitter:description', pageDesc);
    setMeta('name', 'twitter:image', absImg);
    setMeta('name', 'twitter:site', seoConfig.twitterHandle || '');

    // Search Engine Ownership Verification Meta Tags
    setMeta('name', 'google-site-verification', seoConfig.googleVerification || '');
    setMeta('name', 'msvalidate.01', seoConfig.bingVerification || '');
    setMeta('name', 'y_key', seoConfig.yahooVerification || '');
    setMeta('name', 'yandex-verification', seoConfig.yandexVerification || '');

    setLink('canonical', canonicalUrl);
    if (seoConfig.enableHreflang !== false) {
      setLink('alternate', canonicalUrl, 'en');
      setLink('alternate', canonicalUrl, 'hi');
      setLink('alternate', canonicalUrl, 'x-default');
    }

    // Dynamic Schema.org JSON-LD Structured Data
    const existingScript = document.getElementById('dynamic-seo-jsonld');
    if (seoConfig.enableStructuredData === false) {
      if (existingScript) existingScript.remove();
      return;
    }

    const graphs: Record<string, unknown>[] = [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: seoConfig.organizationName || websiteName,
        url: origin,
        ...(seoConfig.organizationLogoUrl || absImg
          ? {logo: seoConfig.organizationLogoUrl || absImg}
          : {}),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: websiteName,
        url: origin,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/category/all?search={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ];

    if (activePage === 'product' && selectedProduct) {
      graphs.push({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: selectedProduct.name,
        description: pageDesc,
        sku: selectedProduct.sku,
        image: absImg ? [absImg] : undefined,
        category: selectedProduct.category,
        brand: {'@type': 'Brand', name: websiteName},
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'INR',
          price: selectedProduct.salePrice || selectedProduct.regularPrice,
          availability:
            selectedProduct.stock > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      });
      graphs.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/`},
          {
            '@type': 'ListItem',
            position: 2,
            name: selectedProduct.category,
            item: `${origin}/category/${selectedProduct.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          },
          {'@type': 'ListItem', position: 3, name: selectedProduct.name, item: canonicalUrl},
        ],
      });
    }

    let scriptEl = existingScript as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.type = 'application/ld+json';
      scriptEl.id = 'dynamic-seo-jsonld';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(graphs);
  }, [activePage, activeCategorySlug, selectedProduct, websiteName, websiteTagline, seoConfig, siteUrl, homepage.categories]);

  const navbarRoute: ActiveRoute =
    activePage === 'category'
      ? {page: 'category', slug: activeCategorySlug}
      : activePage === 'product'
        ? {page: 'product', slug: activeProductSlug}
        : activePage === 'page'
          ? {page: 'page', slug: activeCmsSlug}
          : activePage === 'vendor_store'
            ? {page: 'vendor_store', slug: activeVendorSlug}
            : {page: activePage};

  const activeBtnPreset = getButtonStylePreset(buttonStyleId);
  const usePresetBtnColors = buttonStyleId > 1;
  const isOutlineBtn = activeBtnPreset.archetype.key === 'outline_refined';

  const isSurfaceDark = isHexColorDark(theme.surfaceBgColor);
  const isPageDark = isHexColorDark(theme.pageBgColor);
  const defaultMuted = isSurfaceDark ? '#B6C0CE' : '#6B5E52';
  const defaultBorder = isSurfaceDark
    ? theme.headerBorderColor || '#334155'
    : theme.headerBorderColor || '#E4D9C8';

  const useCustomBtnColors = Boolean(buttonColors.customColorsEnabled);
  const customPrimarySpec = useCustomBtnColors ? buttonColors.primaryCta : undefined;

  const resolvedPrimaryBtnBg =
    customPrimarySpec?.bgColor ||
    resolveEffectiveColor(
      theme,
      'primaryBtnBgColor',
      isOutlineBtn
        ? activeBtnPreset.palette.surface
        : usePresetBtnColors
          ? activeBtnPreset.palette.accent
          : theme.primaryAccentColor,
    );
  const rawPrimaryBtnText =
    customPrimarySpec?.textColor ||
    resolveEffectiveColor(
      theme,
      'primaryBtnTextColor',
      isOutlineBtn
        ? activeBtnPreset.palette.accent
        : usePresetBtnColors
          ? activeBtnPreset.palette.accentText
          : isHexColorDark(theme.primaryAccentColor)
            ? '#FFFFFF'
            : '#18181B',
    );
  const resolvedPrimaryBtnText = ensureContrastText(resolvedPrimaryBtnBg, rawPrimaryBtnText);
  const resolvedPrimaryBtnBorder = customPrimarySpec?.borderColor || '';

  const resolvedSecondaryBtnBg = resolveEffectiveColor(
    theme,
    'secondaryBtnBgColor',
    isSurfaceDark ? theme.pageBgColor : '#FAF7F2',
  );
  const resolvedSecondaryBtnText = ensureContrastText(
    resolvedSecondaryBtnBg,
    resolveEffectiveColor(theme, 'secondaryBtnTextColor', theme.bodyColor),
  );
  const resolvedBannerCtaBg = resolveEffectiveColor(theme, 'bannerCtaBgColor', '#FAF7F2');
  const resolvedBannerCtaText = ensureContrastText(
    resolvedBannerCtaBg,
    resolveEffectiveColor(theme, 'bannerCtaTextColor', '#1F1A16'),
  );

  const hasCatIconOverride =
    isThemeFieldOverridden(theme, 'categoryIconColor') ||
    isThemeFieldOverridden(theme, 'categoryIconAccentColor');
  const hasCustomInputOverride =
    isThemeFieldOverridden(theme, 'inputBgColor') ||
    isThemeFieldOverridden(theme, 'inputBorderColor') ||
    isThemeFieldOverridden(theme, 'inputTextColor');

  const themeCssVars =
    activePage === 'admin'
      ? undefined
      : ({
          '--theme-page-bg': theme.pageBgColor,
          '--theme-surface-bg': theme.surfaceBgColor,
          '--theme-accent': theme.primaryAccentColor,
          '--theme-accent-fg': ensureContrastText(theme.primaryAccentColor, '#FFFFFF'),
          '--theme-border-color': resolveEffectiveColor(theme, 'cardBorderColor', defaultBorder),
          '--theme-muted-color': resolveEffectiveColor(theme, 'mutedTextColor', defaultMuted),
          '--theme-h1-font': resolveFontStack(theme.h1Font, "'Cormorant Garamond', serif"),
          '--theme-h1-color': theme.h1Color,
          '--theme-h1-size': `${typographySizes.h1SizePx || theme.h1SizePx || 44}px`,
          ...(theme.h1Bold !== undefined ? {'--theme-h1-weight': theme.h1Bold ? '700' : '400'} : {}),
          ...(theme.h1Italic !== undefined ? {'--theme-h1-style': theme.h1Italic ? 'italic' : 'normal'} : {}),
          '--theme-h2-font': resolveFontStack(theme.h2Font, "'Cormorant Garamond', serif"),
          '--theme-h2-color': theme.h2Color,
          '--theme-h2-size': `${typographySizes.h2SizePx || theme.h2SizePx || 30}px`,
          ...(theme.h2Bold !== undefined ? {'--theme-h2-weight': theme.h2Bold ? '700' : '400'} : {}),
          ...(theme.h2Italic !== undefined ? {'--theme-h2-style': theme.h2Italic ? 'italic' : 'normal'} : {}),
          '--theme-body-font': resolveFontStack(theme.bodyFont, "'Plus Jakarta Sans', sans-serif"),
          '--theme-body-color': theme.bodyColor,
          '--theme-body-size': `${typographySizes.bodySizePx || theme.bodySizePx || 15}px`,
          ...(theme.bodyBold !== undefined ? {'--theme-body-weight': theme.bodyBold ? '700' : '400'} : {}),
          ...(theme.bodyItalic !== undefined ? {'--theme-body-style': theme.bodyItalic ? 'italic' : 'normal'} : {}),
          '--typo-category-title-size': `${typographySizes.categoryTitleSizePx || 22}px`,
          '--typo-category-subtitle-size': `${typographySizes.categorySubtitleSizePx || 13}px`,
          '--typo-product-title-size': `${typographySizes.productTitleSizePx || 18}px`,
          '--typo-product-price-size': `${typographySizes.productPriceSizePx || 16}px`,
          '--typo-product-desc-size': `${typographySizes.productDescSizePx || 14}px`,
          ...(cartColors.customColorsEnabled
            ? {
                '--cart-bg': cartColors.bgColor || '#FAF7F2',
                '--cart-surface-bg': cartColors.surfaceBgColor || '#FFFFFF',
                '--cart-text': cartColors.textColor || '#1F1A16',
                '--cart-muted': cartColors.mutedTextColor || '#6B5E52',
                '--cart-accent': cartColors.accentColor || '#7A241D',
                '--cart-border': cartColors.borderColor || '#E4D9C8',
                '--cart-btn-bg': cartColors.buttonBgColor || '#7A241D',
                '--cart-btn-fg': cartColors.buttonTextColor || '#FAF7F2',
                '--cart-badge-bg': cartColors.badgeBgColor || '#7A241D',
                '--cart-badge-fg': cartColors.badgeTextColor || '#FAF7F2',
              }
            : {}),
          '--theme-product-title-color': resolveEffectiveColor(
            theme,
            'productTitleColor',
            theme.h1Color || theme.bodyColor,
          ),
          '--theme-product-title-hover-color': resolveEffectiveColor(
            theme,
            'productTitleHoverColor',
            theme.primaryAccentColor,
          ),
          '--theme-product-category-color': resolveEffectiveColor(
            theme,
            'productCategoryColor',
            resolveEffectiveColor(theme, 'mutedTextColor', defaultMuted),
          ),
          '--theme-product-excerpt-color': resolveEffectiveColor(
            theme,
            'productExcerptColor',
            resolveEffectiveColor(theme, 'mutedTextColor', defaultMuted),
          ),
          '--theme-product-price-color': resolveEffectiveColor(
            theme,
            'productPriceColor',
            theme.bodyColor,
          ),
          '--theme-product-regular-price-color': resolveEffectiveColor(
            theme,
            'productRegularPriceColor',
            isSurfaceDark ? '#94A3B8' : '#8C7E70',
          ),
          '--theme-product-discount-color': resolveEffectiveColor(
            theme,
            'productDiscountColor',
            theme.primaryAccentColor,
          ),
          '--theme-product-badge-color': resolveEffectiveColor(
            theme,
            'productBadgeColor',
            '#9A6F26',
          ),
          '--theme-link-color': resolveEffectiveColor(
            theme,
            'linkColor',
            theme.primaryAccentColor,
          ),
          '--theme-link-hover-color': resolveEffectiveColor(
            theme,
            'linkHoverColor',
            theme.headerAccentColor || theme.primaryAccentColor,
          ),
          '--theme-cat-icon-color': resolveEffectiveColor(
            theme,
            'categoryIconColor',
            theme.primaryAccentColor,
          ),
          '--theme-cat-icon-accent': resolveEffectiveColor(
            theme,
            'categoryIconAccentColor',
            '#B58938',
          ),
          '--theme-cat-icon-bg': resolveEffectiveColor(
            theme,
            'categoryIconBgColor',
            isPageDark ? theme.surfaceBgColor : '#FAF7F2',
          ),
          '--theme-cat-icon-border': resolveEffectiveColor(
            theme,
            'categoryIconBorderColor',
            isPageDark ? defaultBorder : '#DFC99B',
          ),
          '--theme-cat-icon-line': resolveEffectiveColor(
            theme,
            'categoryIconLineColor',
            '#B58938',
          ),
          '--theme-cat-eyebrow-color': resolveEffectiveColor(
            theme,
            'categoryShowcaseEyebrowColor',
            '#9A6F26',
          ),
          '--theme-cat-title-color': resolveEffectiveColor(
            theme,
            'categoryShowcaseTitleColor',
            theme.h2Color || theme.bodyColor,
          ),
          '--theme-cat-subtitle-color': resolveEffectiveColor(
            theme,
            'categoryShowcaseSubtitleColor',
            resolveEffectiveColor(theme, 'mutedTextColor', defaultMuted),
          ),
          '--theme-cat-card-bg': resolveEffectiveColor(
            theme,
            'categoryCardBgColor',
            theme.surfaceBgColor,
          ),
          '--theme-cat-card-title-color': resolveEffectiveColor(
            theme,
            'categoryCardTitleColor',
            theme.h2Color || theme.bodyColor,
          ),
          '--theme-cat-card-subtitle-color': resolveEffectiveColor(
            theme,
            'categoryCardSubtitleColor',
            resolveEffectiveColor(theme, 'mutedTextColor', defaultMuted),
          ),
          '--theme-hero-bg': resolveEffectiveColor(
            theme,
            'heroBgColor',
            isPageDark ? theme.surfaceBgColor : '#F3ECE1',
          ),
          '--theme-hero-border': resolveEffectiveColor(theme, 'heroBorderColor', defaultBorder),
          '--theme-hero-eyebrow-color': resolveEffectiveColor(
            theme,
            'heroEyebrowColor',
            '#9A6F26',
          ),
          '--theme-banner-eyebrow-color': resolveEffectiveColor(
            theme,
            'bannerEyebrowColor',
            '#E8C67A',
          ),
          '--theme-banner-title-color': resolveEffectiveColor(
            theme,
            'bannerTitleColor',
            '#FAF7F2',
          ),
          '--theme-banner-subtitle-color': resolveEffectiveColor(
            theme,
            'bannerSubtitleColor',
            '#E4D9C8',
          ),
          '--theme-banner-cta-bg': resolvedBannerCtaBg,
          '--theme-banner-cta-text': resolvedBannerCtaText,
          '--theme-banner-split-cta-color': resolveEffectiveColor(
            theme,
            'bannerSplitCtaColor',
            '#F2D89B',
          ),
          '--theme-banner-scrim-color': resolveEffectiveColor(
            theme,
            'bannerOverlayScrimColor',
            '#1F1A16',
          ),
          '--theme-story-bg': resolveEffectiveColor(
            theme,
            'storyBannerBgColor',
            theme.surfaceBgColor,
          ),
          '--theme-story-eyebrow-color': resolveEffectiveColor(
            theme,
            'storyBannerEyebrowColor',
            '#9A6F26',
          ),
          '--theme-story-body-color': resolveEffectiveColor(
            theme,
            'storyBannerBodyColor',
            theme.bodyColor,
          ),
          '--theme-secondary-btn-bg': resolvedSecondaryBtnBg,
          '--theme-secondary-btn-text': resolvedSecondaryBtnText,
          '--theme-secondary-btn-border': resolveEffectiveColor(
            theme,
            'secondaryBtnBorderColor',
            defaultBorder,
          ),
          '--theme-countdown-bg': resolveEffectiveColor(
            theme,
            'countdownBgColor',
            isSurfaceDark ? theme.pageBgColor : '#FFF8EC',
          ),
          '--theme-countdown-border': resolveEffectiveColor(
            theme,
            'countdownBorderColor',
            isSurfaceDark ? defaultBorder : '#DFC48C',
          ),
          '--theme-countdown-text': resolveEffectiveColor(
            theme,
            'countdownTextColor',
            theme.primaryAccentColor,
          ),
          '--theme-countdown-box-bg': resolveEffectiveColor(
            theme,
            'countdownTimerBoxBgColor',
            theme.surfaceBgColor,
          ),
          '--theme-countdown-num-color': resolveEffectiveColor(
            theme,
            'countdownTimerNumColor',
            theme.bodyColor,
          ),
          '--theme-countdown-banner-bg': resolveEffectiveColor(
            theme,
            'countdownBannerBgColor',
            '#2B1D16',
          ),
          '--theme-countdown-banner-text': resolveEffectiveColor(
            theme,
            'countdownBannerTextColor',
            '#F2D89B',
          ),
          '--theme-trust-icon-color': resolveEffectiveColor(
            theme,
            'trustIconColor',
            '#9A6F26',
          ),
          '--theme-trust-title-color': resolveEffectiveColor(
            theme,
            'trustTitleColor',
            theme.bodyColor,
          ),
          '--theme-trust-subtitle-color': resolveEffectiveColor(
            theme,
            'trustSubtitleColor',
            resolveEffectiveColor(theme, 'mutedTextColor', defaultMuted),
          ),
          '--theme-input-bg': resolveEffectiveColor(theme, 'inputBgColor', theme.surfaceBgColor),
          '--theme-input-border': resolveEffectiveColor(
            theme,
            'inputBorderColor',
            defaultBorder,
          ),
          '--theme-input-text': resolveEffectiveColor(theme, 'inputTextColor', theme.bodyColor),
          '--store-page-px': `${Math.max(8, Math.min(140, homepage.layoutSpacing?.pageSidePaddingPx ?? 15))}px`,
          '--store-btn-bg': resolvedPrimaryBtnBg,
          '--store-btn-fg': resolvedPrimaryBtnText,
          '--store-btn-radius': `${activeBtnPreset.archetype.radiusPx}px`,
          '--store-btn-weight': `${activeBtnPreset.archetype.fontWeight}`,
          '--store-btn-tracking': activeBtnPreset.archetype.letterSpacing,
          '--store-btn-transform': activeBtnPreset.archetype.uppercase ? 'uppercase' : 'none',
          '--store-btn-shadow': activeBtnPreset.archetype.shadowCss,
          '--store-btn-border': resolvedPrimaryBtnBorder
            ? `1.5px solid ${resolvedPrimaryBtnBorder}`
            : activeBtnPreset.archetype.borderMode === 'double'
              ? `3px double ${activeBtnPreset.palette.accentText}`
              : activeBtnPreset.archetype.borderMode === 'solid' ||
                  activeBtnPreset.archetype.borderMode === 'offset'
                ? `1.5px solid ${resolvedPrimaryBtnBg}`
                : '1px solid transparent',
          ...(useCustomBtnColors && buttonColors.addToCart?.bgColor
            ? {'--btn-add-bg': buttonColors.addToCart.bgColor}
            : {}),
          ...(useCustomBtnColors && buttonColors.addToCart?.textColor
            ? {
                '--btn-add-fg': ensureContrastText(
                  buttonColors.addToCart?.bgColor || resolvedPrimaryBtnBg,
                  buttonColors.addToCart.textColor,
                ),
              }
            : {}),
          ...(useCustomBtnColors && buttonColors.addToCart?.borderColor
            ? {'--btn-add-border': buttonColors.addToCart.borderColor}
            : {}),
          ...(useCustomBtnColors && buttonColors.buyNow?.bgColor
            ? {'--btn-buy-bg': buttonColors.buyNow.bgColor}
            : {}),
          ...(useCustomBtnColors && buttonColors.buyNow?.textColor
            ? {
                '--btn-buy-fg': ensureContrastText(
                  buttonColors.buyNow?.bgColor || resolvedPrimaryBtnBg,
                  buttonColors.buyNow.textColor,
                ),
              }
            : {}),
          ...(useCustomBtnColors && buttonColors.buyNow?.borderColor
            ? {'--btn-buy-border': buttonColors.buyNow.borderColor}
            : {}),
          ...(useCustomBtnColors && buttonColors.checkout?.bgColor
            ? {'--btn-checkout-bg': buttonColors.checkout.bgColor}
            : {}),
          ...(useCustomBtnColors && buttonColors.checkout?.textColor
            ? {
                '--btn-checkout-fg': ensureContrastText(
                  buttonColors.checkout?.bgColor || resolvedPrimaryBtnBg,
                  buttonColors.checkout.textColor,
                ),
              }
            : {}),
          ...(useCustomBtnColors && buttonColors.checkout?.borderColor
            ? {'--btn-checkout-border': buttonColors.checkout.borderColor}
            : {}),
          '--fp-card-radius': `${frontPageDesign.cardRadiusPx ?? 12}px`,
          '--fp-card-border-width':
            frontPageDesign.surfaceElevation === 'bold_border' ? '2px' : '1px',
          '--fp-card-shadow':
            frontPageDesign.surfaceElevation === 'soft_shadow'
              ? '0 8px 24px -10px rgba(0, 0, 0, 0.14)'
              : 'none',
        } as Record<string, string>);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const rootStyle = document.documentElement.style;
    const appliedKeys: string[] = [];
    if (themeCssVars) {
      for (const [k, v] of Object.entries(themeCssVars)) {
        if (k.startsWith('--') && typeof v === 'string') {
          rootStyle.setProperty(k, v);
          appliedKeys.push(k);
        }
      }
    }
    return () => {
      for (const k of appliedKeys) {
        rootStyle.removeProperty(k);
      }
    };
  }, [themeCssVars]);

  const showDesktopSideMenu = desktopSideMenuEnabled && activePage !== 'admin';

  return (
    <div
      id={activePage === 'admin' ? undefined : 'storefront-shell'}
      data-cat-icon-override={hasCatIconOverride ? 'true' : undefined}
      data-custom-inputs={hasCustomInputOverride ? 'true' : undefined}
      data-cart-custom={cartColors.customColorsEnabled ? 'true' : undefined}
      style={themeCssVars}
      className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1F1A16] relative overflow-x-clip"
    >
      {/* Server-Month Driven Dynamic Festival Backdrop */}
      <FestivalBackdrop theme={festival.activeTheme} />

      <Navbar
        websiteName={websiteName}
        websiteTagline={websiteTagline}
        cartCount={totalBagCount}
        cartSubtotal={totalBagSubtotal}
        activeRoute={navbarRoute}
        currency={currency}
        enabledCurrencies={enabledCurrencies}
        rates={rates}
        language={language}
        customerName={customerUser?.name}
        brandLogoUrl={homepage.brandLogoUrl}
        brandLogoPreset={homepage.brandLogoPreset}
        brandLogoStyle={homepage.brandLogoStyle}
        logoColors={logoColors}
        headerPreset={headerPreset}
        menuStyleId={menuStyleId}
        sideMenuStyleId={sideMenuStyleId}
        ajaxSearchStyleId={ajaxSearchStyleId}
        ajaxSearchDesktopPlacement={ajaxSearchDesktopPlacement}
        ajaxSearchMobilePlacement={ajaxSearchMobilePlacement}
        cartWidgetStyleId={cartWidgetStyleId}
        cartDesktopPlacement={cartDesktopPlacement}
        cartMobilePlacement={cartMobilePlacement}
        buttonStyleId={buttonStyleId}
        buttonColors={buttonColors}
        cartColors={cartColors}
        supportPhone={supportPhone}
        theme={theme}
        topHeader={homepage.topHeader}
        multiSellerEnabled={Boolean(multiSellerConfig?.enabled)}
        menuItems={menuItems}
        products={products}
        festival={festival}
        onChangeCurrency={setCurrency}
        onChangeLanguage={setLanguage}
        onOpenCart={() => setDrawerOpen(true)}
        onQuickAddProduct={(prod) => handleAddToCart(prod, undefined, 1, false)}
        onNavigate={handleNavigateRoute}
        onSelectProduct={handleSelectProduct}
      />

      {/* AJAX Cart Confirmation Toast */}
      {cartToast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-[#1F1A16] text-[#FAF7F2] px-4 py-2.5 rounded-lg shadow-xl border border-[#B58938] text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#E8C67A]" />
          <span>{cartToast}</span>
        </div>
      )}

      <div
        className={`flex-1 relative z-20 ${
          showDesktopSideMenu
            ? `lg:flex lg:items-start ${desktopSideMenuPosition === 'right' ? 'lg:flex-row-reverse' : 'lg:flex-row'}`
            : ''
        }`}
      >
        {showDesktopSideMenu && (
          <SideMenuPanel
            sideMenuStyleId={sideMenuStyleId}
            position={desktopSideMenuPosition}
            websiteName={websiteName}
            websiteTagline={websiteTagline}
            brandLogoUrl={homepage.brandLogoUrl}
            brandLogoPreset={homepage.brandLogoPreset}
            brandLogoStyle={homepage.brandLogoStyle}
            menuItems={menuItems}
            activeRoute={navbarRoute}
            cartCount={totalBagCount}
            currency={currency}
            enabledCurrencies={enabledCurrencies}
            customerName={customerUser?.name}
            supportPhone={supportPhone}
            onChangeCurrency={setCurrency}
            onOpenCart={() => setDrawerOpen(true)}
            onNavigate={handleNavigateRoute}
          />
        )}
        <div className="flex-1 min-w-0">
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
            multiSellerEnabled={Boolean(multiSellerConfig?.enabled)}
            globalShowAddToCart={globalShowAddToCart}
            globalShowBuyNow={globalShowBuyNow}
            frontPageDesign={frontPageDesign}
            storefrontShipping={storefrontShipping}
            onSelectProduct={handleSelectProduct}
            onSelectCategory={handleOpenCategory}
            onQuickAdd={(product) => handleAddToCart(product, undefined, 1, false)}
            onBuyNow={(product) => handleAddToCart(product, undefined, 1, true)}
            onOpenAbout={() => handleNavigateRoute({page: 'about'})}
          />
        )}

        <Suspense
          fallback={
            <div className="min-h-[40vh] flex items-center justify-center px-4 py-16">
              <div className="flex flex-col items-center gap-3 text-[#6B5E52]">
                <span className="w-7 h-7 rounded-full border-2 border-[#E4D9C8] border-t-[#7A241D] animate-spin" />
                <span className="text-xs font-medium tracking-wide">Loading view…</span>
              </div>
            </div>
          }
        >
        {activePage === 'category' && (
          <CategoryPage
            products={products}
            categories={homepage.categories}
            activeCategorySlug={activeCategorySlug}
            currency={currency}
            enabledCurrencies={enabledCurrencies}
            rates={rates}
            pageCountdown={homepage.pageCountdown}
            globalShowAddToCart={globalShowAddToCart}
            globalShowBuyNow={globalShowBuyNow}
            frontPageDesign={frontPageDesign}
            categoryPageStyleId={categoryPageStyleId}
            categoryPageConfig={categoryPageConfig}
            theme={theme}
            onChangeCurrency={setCurrency}
            onSelectCategory={handleOpenCategory}
            onSelectProduct={handleSelectProduct}
            onQuickAdd={(product) => handleAddToCart(product, undefined, 1, false)}
            onBuyNow={(product) => handleAddToCart(product, undefined, 1, true)}
          />
        )}

        {activePage === 'product' && selectedProduct && (
          <ProductDetailView
            websiteName={websiteName}
            product={selectedProduct}
            allProducts={products}
            relatedProducts={relatedProducts}
            currency={currency}
            enabledCurrencies={enabledCurrencies}
            rates={rates}
            reviewsConfig={reviewsConfig}
            initialReviewToken={reviewToken}
            initialOrderNumber={reviewOrderNumber}
            productPageStyleId={productPageStyleId}
            productDescriptionStyleId={productDescriptionStyleId}
            productReviewStyleId={productReviewStyleId}
            buttonStyleId={buttonStyleId}
            globalShowAddToCart={globalShowAddToCart}
            globalShowBuyNow={globalShowBuyNow}
            storefrontFeatures={storefrontFeatures}
            theme={theme}
            productPageColors={productPageColors}
            productDescriptionColors={productDescriptionColors}
            savedSizeCharts={savedSizeCharts}
            storefrontShipping={storefrontShipping}
            questionsEnabled={reviewsConfig.questionsEnabled !== false}
            multiSellerEnabled={Boolean(multiSellerConfig?.enabled)}
            customerToken={customerToken}
            onOpenAccount={() => handleNavigateRoute({page: 'account', mode: 'customer'})}
            onNavigateVendor={(vendorSlug) =>
              handleNavigateRoute({page: 'vendor_store', slug: vendorSlug})
            }
            onChangeCurrency={setCurrency}
            onBackHome={() => handleNavigateRoute({page: 'home'})}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
          />
        )}

        {activePage === 'page' && (
          <CmsPageView
            slug={activeCmsSlug}
            websiteName={websiteName}
            defaultPageStyleId={defaultPageStyleId}
            defaultPostStyleId={defaultPostStyleId}
            products={products}
            currency={currency}
            rates={rates}
            onSelectProduct={handleSelectProduct}
            onSelectCategory={handleOpenCategory}
            onBackHome={() => handleNavigateRoute({page: 'home'})}
          />
        )}

        {(activePage === 'vendors' || activePage === 'vendor_store') && (
          <VendorStorefrontPage
            vendorSlug={activePage === 'vendor_store' ? activeVendorSlug : undefined}
            websiteName={websiteName}
            currency={currency}
            rates={rates}
            onSelectProduct={handleSelectProduct}
            onQuickAdd={(prod) => handleAddToCart(prod, undefined, 1, false)}
            onSelectVendor={(slug) => handleNavigateRoute({page: 'vendor_store', slug})}
            onOpenDirectory={() => handleNavigateRoute({page: 'vendors'})}
            onBecomeSeller={() => handleNavigateRoute({page: 'account', mode: 'seller'})}
            customerToken={customerToken}
            onOpenAccount={() => handleNavigateRoute({page: 'account', mode: 'customer'})}
            onBackHome={() => handleNavigateRoute({page: 'home'})}
          />
        )}

        {(activePage === 'cart' || activePage === 'checkout') && (
          <CartCheckoutPage
            mode={activePage === 'checkout' ? 'checkout' : 'cart'}
            websiteName={websiteName}
            items={cartItems}
            products={products}
            currency={currency}
            enabledCurrencies={enabledCurrencies}
            rates={rates}
            gateways={gateways}
            upiDirectConfig={upiDirectConfig}
            cartColors={cartColors}
            cartPageConfig={cartPageConfig}
            checkoutPageConfig={checkoutPageConfig}
            customerToken={customerToken}
            customerUser={customerUser}
            geolocationEnabled={geolocationEnabled}
            geoInfo={geoInfo}
            localPickupEnabled={Boolean(shiprocketCfg?.localPickupEnabled)}
            localPickupAddress={shiprocketCfg?.localPickupAddress || ''}
            shippingMethods={shippingMethods}
            storefrontShipping={storefrontShipping}
            onChangeCurrency={setCurrency}
            onBackHome={() => handleNavigateRoute({page: 'home'})}
            onGoToCart={() => handleNavigateRoute({page: 'cart'})}
            onGoToCheckout={() => handleNavigateRoute({page: 'checkout'})}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onQuickAddProduct={(prod) => handleAddToCart(prod, undefined, 1, false)}
            onOrderSuccess={() => {
              setCartItems([]);
              void loadStoreData();
            }}
          />
        )}

        {activePage === 'track' && <TrackOrderPage />}

        {activePage === 'about' && (
          <AboutUsPage
            websiteName={websiteName}
            storyBanner={homepage.storyBanner}
            onBrowseCatalog={() => handleOpenCategory('all')}
          />
        )}

        {activePage === 'contact' && (
          <ContactUsPage
            websiteName={websiteName}
            supportEmail={supportEmail}
            supportPhone={supportPhone}
            contactPageStyleId={contactPageStyleId}
            contactPageConfig={contactPageConfig}
          />
        )}

        {activePage === 'policies' && <PoliciesPage websiteName={websiteName} />}

        {activePage === 'account' && (
          <CustomerAccountPage
            token={customerToken}
            user={customerUser}
            currency={currency}
            rates={rates}
            initialPortalMode={accountPortalMode}
            reviewToken={reviewToken}
            reviewOrderNumber={reviewOrderNumber}
            onSelectProduct={handleSelectProduct}
            onChangePortalMode={setAccountPortalMode}
            multiSellerEnabled={Boolean(multiSellerConfig?.enabled)}
            categories={homepage.categories.map((c) => c.name)}
            onAuthSuccess={(tok, usr) => {
              setCustomerToken(tok);
              setCustomerUser(usr);
            }}
            onLogout={() => {
              void fetch('/api/auth/logout', {method: 'POST', credentials: 'include'}).catch(
                () => {},
              );
              setCustomerToken('');
              setCustomerUser(null);
            }}
            loginPanels={loginPanels}
            websiteName={websiteName}
          />
        )}

        {activePage === 'admin' && (
          <AdminPanel
            language={language}
            onChangeLanguage={setLanguage}
            onCatalogUpdated={() => void loadStoreData()}
            onViewProduct={handleSelectProduct}
            loginPanels={loginPanels}
            websiteName={websiteName}
          />
        )}
        </Suspense>
        </div>
      </div>

      <CartDrawer
        open={drawerOpen}
        items={cartItems}
        products={products}
        currency={currency}
        rates={rates}
        cartWidgetStyleId={cartWidgetStyleId}
        buttonStyleId={buttonStyleId}
        cartColors={cartColors}
        storefrontShipping={storefrontShipping}
        freeShippingBarEnabled={storefrontFeatures.freeShippingBarEnabled}
        freeShippingThresholdInr={storefrontFeatures.freeShippingThresholdInr}
        onClose={() => setDrawerOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onQuickAddProduct={(prod) => handleAddToCart(prod, undefined, 1, false)}
        onGoToCartPage={() => handleNavigateRoute({page: 'cart'})}
        onGoToCheckoutPage={() => handleNavigateRoute({page: 'checkout'})}
      />

      <WishlistDrawer
        enabled={storefrontFeatures.wishlistEnabled}
        products={products}
        currency={currency}
        rates={rates}
        onSelectProduct={handleSelectProduct}
        onAddToCart={(prod) => handleAddToCart(prod, undefined, 1, false)}
      />

      <StorefrontFooter
        websiteName={websiteName}
        websiteTagline={websiteTagline}
        brandLogoUrl={homepage.brandLogoUrl}
        brandLogoPreset={homepage.brandLogoPreset}
        brandLogoStyle={homepage.brandLogoStyle}
        footerConfig={homepage.footer}
        theme={theme}
        customerSignedIn={Boolean(customerUser)}
        onNavigate={handleNavigateRoute}
      />
    </div>
  );
}
