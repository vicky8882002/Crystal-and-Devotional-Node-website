import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Bell,
  BookOpen,
  Calculator,
  Check,
  Code2,
  Copy,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FolderTree,
  Gift,
  Globe,
  GripVertical,
  Image as ImageIcon,
  ImagePlus,
  LayoutDashboard,
  LayoutGrid,
  LayoutTemplate,
  ListTree,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Package,
  Palette,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Ruler,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Star,
  Store,
  Tag,
  Trash2,
  Truck,
  Unlock,
  UploadCloud,
  UserCheck,
  UserX,
  Users,
  Webhook,
  X,
  ZoomIn,
} from 'lucide-react';
import {useCallback, useEffect, useState, type ChangeEvent, type FormEvent} from 'react';
import {createPortal} from 'react-dom';
import {
  CURRENCY_META,
  DEFAULT_CURRENCY_CONFIG,
  DEFAULT_UPI_DIRECT_CONFIG,
  formatCurrency,
  formatDirectCurrency,
  formatINR,
  getDiscountPercent,
  resolveProductOfferDisplay,
  slugify,
  type AdminAuthStatus,
  type AdminRole,
  type AdminUserProfile,
  type AttributeOptionTerm,
  type BackorderMode,
  type BannerBlock,
  type BannerMediaType,
  type BannerWidthMode,
  type BrandLogoDisplayMode,
  type BrandLogoPreset,
  type BrandLogoStyleConfig,
  type CategoryBannerLayout,
  type CategoryBannerRow,
  type CategoryHighlight,
  type CmsPostPage,
  type ContactInquiry,
  type CountdownPageKey,
  type Coupon,
  type CurrencyCode,
  type CustomerProfile,
  type EcommerceMenuPresetId,
  type EmailDispatchLog,
  type FestivalThemeKey,
  type GoogleReviewItem,
  type HomepageSectionItem,
  type LayoutSpacingConfig,
  type MediaAssetItem,
  type MenuItemKind,
  type MenuLinkType,
  type MenuSubItemConfig,
  type OAuthProviderId,
  type Order,
  type OrderStatus,
  type PhpFileEntry,
  type PortalPathsConfig,
  type Product,
  type ProductAttribute,
  type ProductCtaOverride,
  type ProductCustomSpecItem,
  type ProductCustomTabItem,
  type ProductTabLayoutMode,
  type ProductTabsConfig,
  type ProductNotificationSubscriber,
  type ProductOfferConfig,
  type ProductQuestion,
  type ProductReview,
  type ProductSizeChart,
  type ProductStatus,
  type ProductType,
  type ProductVariant,
  type StoreSettings,
  type StoryBannerItem,
  type SummerBannerSlide,
  TAX_MODE_OPTIONS,
  getTaxModeMeta,
  type TaxMode,
  type ThemeTypographyAndColorConfig,
  type UpiDirectConfig,
  type WebhookConfig,
  type WebhookDeliveryLog,
} from '../lib/storeTypes.ts';
import {readFileAsDataUrlSafe, readFileAsTextSafe} from '../lib/safeFileRead.ts';
import {
  DEFAULT_PORTAL_PATHS,
  OAUTH_PROVIDER_META,
  formatAuthProviderLabel,
} from '../lib/oauthMeta.ts';
import {SsoButtonsGrid} from './SsoButtonsGrid.tsx';
import {
  DEFAULT_BRAND_LOGO_STYLE,
  DEFAULT_BUTTON_COLORS_CONFIG,
  DEFAULT_FOOTER_BUILDER,
  DEFAULT_LAYOUT_SPACING,
  DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
  DEFAULT_THEME_CONFIG,
  DEFAULT_TOP_HEADER_CMS,
  ECOMMERCE_MENU_PRESETS,
  OFFWHITE_EMERALD_GOLD_BUTTON_COLORS,
  OFFWHITE_EMERALD_GOLD_FOOTER_COLORS,
  OFFWHITE_EMERALD_GOLD_PDP_COLORS,
  OFFWHITE_EMERALD_GOLD_THEME_PRESET,
  THEME_COLOR_OVERRIDE_KEYS,
  buildEffectiveHomepageSections,
  createDefaultBannerCardForCategory,
  createDefaultElementorSection,
  createDefaultElementorWidget,
  getEffectiveAllOfferingsRows,
  getEffectiveCategoryBannerRows,
  isThemeFieldOverridden,
} from '../lib/themeAndBuilder.ts';
import {FontPickerWithPreview} from './admin/FontPickerWithPreview.tsx';
import {
  MENU_ARCHETYPES_10,
  MENU_STYLES_100,
  SIDE_MENU_ARCHETYPES_10,
  SIDE_MENU_STYLES_100,
  getMenuStylePreset,
  getSideMenuStylePreset,
} from '../lib/designPresets.ts';
import {
  EMAIL_PROVIDER_GROUPS,
  WORLDWIDE_EMAIL_PROVIDERS,
  getEmailProviderPreset,
  type EmailSecurityMode,
  type EmailTransportPreference,
} from '../lib/emailProviders.ts';
import {
  ELEMENTOR_SECTION_PRESETS_8,
  createElementorPresetSection,
} from '../lib/commerceDesignPresets.ts';
import {
  ECOMMERCE_THEME_SHIFTS_200,
  THEME_INDUSTRY_FILTERS,
  getEcommerceThemeShift,
  type StoreIndustryKey,
} from '../lib/ecommerceThemes200.ts';
import {
  LOCALIZATION_LANGUAGES,
  formatUnifiedSlugPermalink,
  parseUnifiedSlugPermalink,
} from '../lib/validationAndPricing.ts';
import {
  DEFAULT_FLOATING_ICONS_CONFIG,
  type ProductFloatingIconsConfig,
} from '../lib/floatingIcons.ts';
import {AutoExpandTextarea} from './AutoExpandTextarea.tsx';
import {BannerMedia} from './BannerMedia.tsx';
import {GoogleTranslateControl} from './GoogleTranslateControl.tsx';
import {ImageLightboxModal} from './ImageLightboxModal.tsx';
import {MENU_SHORTCODE_TEMPLATES} from './MenuShortcodeRenderer.tsx';
import {ProductImageFrame} from './ProductImageFrame.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {FloatingIconsPicker} from './admin/FloatingIconsPicker.tsx';
import {AdminQuickSearch, type AdminSearchEntry} from './admin/AdminQuickSearch.tsx';
import {SeoSearchConsoleTab} from './admin/SeoSearchConsoleTab.tsx';
import {LoginPanelStudioTab} from './admin/LoginPanelStudioTab.tsx';
import {CartStudioTab} from './admin/CartStudioTab.tsx';
import {CheckoutStudioTab} from './admin/CheckoutStudioTab.tsx';
import {ImageMotionControl} from './admin/ImageMotionControl.tsx';
import {LoginPanelThemedShell} from './LoginPanelThemedShell.tsx';
import {DEFAULT_IMAGE_MOTION, type ImageMotionConfig} from '../lib/imageMotion.ts';
import {
  DEFAULT_LOGIN_PANELS_CONFIG,
  type LoginPanelsConfig,
} from '../lib/loginPanelDesigns.ts';
import {BrandLockup, BrandLogoMark, MenuIconGraphic} from './SacredArt.tsx';
import {ThemeColorsAdminEditor} from './ThemeColorsAdminEditor.tsx';
import {
  AnalyticsAndFeedsTab,
  CmsPagesAndPostsTab,
  InvoiceSetupTab,
  WebhooksAndCliTab,
  type AnalyticsPayload,
} from './admin/AdminGrowthAndCmsTabs.tsx';
import {
  CouponsManagerTab,
  OrdersExtendedManager,
  ReviewsManagerTab,
  ShippingAndTaxTab,
  downloadAuthenticatedBlob,
} from './admin/AdminOperationsTabs.tsx';
import {DatabaseSyncAndBackupPanel} from './admin/DatabaseSyncAndBackupPanel.tsx';
import {
  AjaxCartButton100Studio,
  ProductDesignAndCtaStudio,
  SizeChartEditorPanel,
} from './admin/CommerceStudioAndSizeChartEditors.tsx';
import {
  FooterStudioAndBuilderTab,
  MultiSellerAdminTab,
  ReviewAndTestimonialStylePicker,
  TopHeaderCmsEditorCard,
} from './admin/DesignStudioAndMultiSellerTabs.tsx';
import {
  ElementorSectionsBuilder,
  SacredIconPicker,
} from './admin/ElementorAndShortcodeEditors.tsx';
import {CategoryPage200Tab} from './admin/CategoryPage200Tab.tsx';
import {EmailTemplateBuilderCard} from './admin/EmailTemplateBuilderCard.tsx';
import {FrontPageTheme500Tab} from './admin/FrontPageTheme500Tab.tsx';
import {MediaLibraryTab, MediaPickerModal} from './admin/MediaLibraryTab.tsx';
import {SizeChartsLibraryTab} from './admin/SizeChartsLibraryTab.tsx';
import {SpecTemplatesLibraryTab} from './admin/SpecTemplatesLibraryTab.tsx';
import {ShortcodesManagerTab} from './admin/ShortcodesManagerTab.tsx';
import {SmsManagerTab} from './admin/SmsManagerTab.tsx';
import {PromoCampaignsTab} from './admin/PromoCampaignsTab.tsx';
import {PortalModal} from './PortalModal.tsx';
import {DEFAULT_EMAIL_TEMPLATES} from '../lib/emailLayoutPresets.ts';
import {setRuntimeCustomShortcodes} from '../lib/shortcodesCatalog.ts';

interface AdminPanelProps {
  language?: string;
  onChangeLanguage?: (lang: string) => void;
  onCatalogUpdated: () => void;
  onViewProduct: (slug: string) => void;
  loginPanels?: LoginPanelsConfig;
  websiteName?: string;
}

type AdminTab =
  | 'overview'
  | 'products'
  | 'editor'
  | 'categories'
  | 'menu'
  | 'front_page_theme'
  | 'category_page_studio'
  | 'homepage'
  | 'colors'
  | 'footer_studio'
  | 'media'
  | 'size_charts'
  | 'spec_templates'
  | 'shortcodes'
  | 'orders'
  | 'reviews'
  | 'coupons'
  | 'shipping_tax'
  | 'payments'
  | 'invoice'
  | 'cms'
  | 'seo'
  | 'login_studio'
  | 'cart_studio'
  | 'checkout_studio'
  | 'analytics'
  | 'multi_seller'
  | 'notifications'
  | 'sms'
  | 'promo_campaigns'
  | 'security'
  | 'webhooks_cli'
  | 'php';

const ROLE_TAB_MAP: Record<AdminRole, AdminTab[]> = {
  super_admin: [
    'overview',
    'products',
    'editor',
    'categories',
    'menu',
    'front_page_theme',
    'category_page_studio',
    'homepage',
    'colors',
    'footer_studio',
    'media',
    'size_charts',
    'spec_templates',
    'shortcodes',
    'orders',
    'reviews',
    'coupons',
    'shipping_tax',
    'payments',
    'invoice',
    'cms',
    'seo',
    'login_studio',
    'cart_studio',
    'checkout_studio',
    'analytics',
    'multi_seller',
    'notifications',
    'sms',
    'promo_campaigns',
    'security',
    'webhooks_cli',
    'php',
  ],
  catalog_manager: [
    'overview',
    'products',
    'editor',
    'categories',
    'menu',
    'front_page_theme',
    'category_page_studio',
    'homepage',
    'colors',
    'footer_studio',
    'media',
    'size_charts',
    'spec_templates',
    'shortcodes',
    'reviews',
    'coupons',
    'promo_campaigns',
    'cms',
    'seo',
    'login_studio',
    'cart_studio',
    'checkout_studio',
  ],
  order_fulfillment: ['overview', 'orders', 'shipping_tax', 'invoice', 'sms', 'analytics'],
  support: ['overview', 'orders', 'reviews', 'notifications', 'sms', 'promo_campaigns', 'cms', 'shortcodes'],
};

function canAccessTab(role: AdminRole, tab: AdminTab): boolean {
  return (ROLE_TAB_MAP[role] || ROLE_TAB_MAP.super_admin).includes(tab);
}

const ALL_ADMIN_TABS: readonly AdminTab[] = ROLE_TAB_MAP.super_admin;

function isValidAdminTab(value: string | null | undefined): value is AdminTab {
  return Boolean(value && ALL_ADMIN_TABS.includes(value as AdminTab));
}

function resolveInitialAdminTab(): AdminTab {
  if (typeof window === 'undefined') return 'overview';
  try {
    const urlTab = new URLSearchParams(window.location.search).get('tab');
    if (isValidAdminTab(urlTab)) return urlTab;
  } catch {
    // ignore URL parse issues
  }
  try {
    const stored = localStorage.getItem('advitya_admin_active_tab');
    if (isValidAdminTab(stored)) return stored;
  } catch {
    // ignore storage issues
  }
  return 'overview';
}

interface TotpSetupPayload {
  secret: string;
  otpauthUrl: string;
  qrDataUrl: string;
}

interface SecurityOverviewResponse {
  auth: StoreSettings['auth'];
  adminEmail: string;
  adminTotpEnabled: boolean;
  callbacks: Record<string, string>;
  oauthConfigured: Record<string, boolean>;
  portalPaths?: PortalPathsConfig;
  users: CustomerProfile[];
}

const PRESET_STUDIO_IMAGES = [
  {
    label: 'Nirakar Rudraksha',
    url: '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
  },
  {
    label: '5 Mukhi Rudraksha',
    url: '/src/assets/images/product_five_mukhi_rudraksha_1796471960860.jpg',
  },
  {
    label: 'Brass Ganesha Idol',
    url: '/src/assets/images/product_brass_ganesha_1796471961255.jpg',
  },
  {
    label: 'Karungali Mala',
    url: '/src/assets/images/product_karungali_mala_1796471962038.jpg',
  },
  {
    label: 'Sphatik Shivling',
    url: '/src/assets/images/product_sphatik_shivling_1796471963545.jpg',
  },
];

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const INBUILT_COLOR_PALETTE: Array<{name: string; hex: string}> = [
  {name: 'Crimson Red', hex: '#DC2626'},
  {name: 'Maroon Sacred', hex: '#7A241D'},
  {name: 'Royal Blue', hex: '#2563EB'},
  {name: 'Turmeric Yellow', hex: '#EAB308'},
  {name: 'Saffron Gold', hex: '#D4AF37'},
  {name: 'Orange Bhagwa', hex: '#EA580C'},
  {name: 'Emerald Green', hex: '#16A34A'},
  {name: 'Obsidian Black', hex: '#1F1A16'},
  {name: 'Pure White', hex: '#FFFFFF'},
  {name: 'Silver Pearl', hex: '#CBD5E1'},
  {name: 'Rudraksha Brown', hex: '#78350F'},
  {name: 'Violet Chakra', hex: '#7C3AED'},
];

function getAttrTermsList(attr: ProductAttribute): AttributeOptionTerm[] {
  if (attr.terms && attr.terms.length > 0) return attr.terms;
  return (attr.options || []).map((label) => ({label}));
}

function normalizeProductAttributesForEditor(attrs?: ProductAttribute[]): ProductAttribute[] {
  return (attrs || []).map((attr) => {
    const terms = getAttrTermsList(attr);
    return {
      ...attr,
      options: terms.map((t) => t.label).filter(Boolean),
      terms,
      usedForVariations: attr.usedForVariations !== false,
      visibleInSpecs: attr.visibleInSpecs !== false,
      displayStyle: attr.displayStyle || 'swatch_dropdown',
    };
  });
}

const EMPTY_FORM = {
  id: '',
  name: '',
  slug: '',
  customPermalink: '',
  sku: '',
  category: 'Rudraksha',
  productType: 'simple' as ProductType,
  tagsText: '',
  attributes: [] as ProductAttribute[],
  groupedProductIds: [] as string[],
  externalUrl: '',
  externalButtonText: 'Buy on Partner Store',
  digitalFileUrl: '',
  downloadLimit: '3',
  downloadExpiryDays: '30',
  regularPrice: '1999',
  salePrice: '1151',
  stock: '20',
  lowStockThreshold: '5',
  outOfStockThreshold: '0',
  backorderMode: 'deny' as BackorderMode,
  weightKg: '0.35',
  shippingClass: '',
  taxClass: 'standard',
  taxMode: 'inclusive' as TaxMode,
  upsellProductIds: [] as string[],
  crossSellProductIds: [] as string[],
  seoMetaTitle: '',
  seoMetaDescription: '',
  seoFocusKeyword: '',
  origin: 'Himalayan Nepal',
  weightOrSize: '18–20 mm',
  badge: 'Lab Certified',
  shortDescription: '',
  description: '',
  ritualNote: '',
  imageUrl: '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
  imageMotion: {...DEFAULT_IMAGE_MOTION} as ImageMotionConfig,
  galleryUrls: [] as string[],
  floatingIcons: {...DEFAULT_FLOATING_ICONS_CONFIG} as ProductFloatingIconsConfig,
  prepaidBonusEligible: false,
  productOffers: [] as ProductOfferConfig[],
  featured: false,
  countdownEnabled: false,
  countdownLabel: 'Sacred Offer Ends In',
  countdownEndsAt: '',
  shiprocketSync: {
    enabled: true,
    hsnCode: '71179090',
    lengthCm: 15,
    breadthCm: 12,
    heightCm: 8,
    shiprocketProductId: '',
    lastSyncedAt: '',
    syncStatus: 'not_synced' as 'not_synced' | 'synced' | 'queued',
  },
  sizeChartId: '',
  sizeChart: undefined as ProductSizeChart | undefined,
  specTemplateId: '',
  customSpecs: [] as ProductCustomSpecItem[],
  customTabs: [] as ProductCustomTabItem[],
  productTabsConfig: {
    layout: 'default' as ProductTabLayoutMode,
    significance: {title: 'Sacred Significance', enabled: true, deleted: false},
    specs: {title: 'Specifications & Tags', enabled: true, deleted: false},
    vidhi: {title: 'Wearing Vidhi', enabled: true, deleted: false},
  } as ProductTabsConfig,
  showAddToCartOverride: 'inherit' as ProductCtaOverride,
  showBuyNowOverride: 'inherit' as ProductCtaOverride,
  productPageStyleId: '',
  productReviewStyleId: '',
  productDescriptionStyleId: '',
  status: 'published' as ProductStatus,
  variants: [
    {id: 'var-1', label: 'Natural Bead (Silk Thread)', priceDelta: 0, stock: 20, galleryUrls: []},
    {id: 'var-2', label: 'Temple Prana-Pratishtha (+Puja)', priceDelta: 251, stock: 10, galleryUrls: []},
  ] as ProductVariant[],
};

export function AdminPanel({
  language,
  onChangeLanguage,
  onCatalogUpdated,
  onViewProduct,
  loginPanels,
  websiteName,
}: AdminPanelProps) {
  const [token, setToken] = useState<string>('');
  const [adminRole, setAdminRole] = useState<AdminRole>('super_admin');
  const [adminLang, setAdminLang] = useState<string>(language || 'en');
  const [rememberMe, setRememberMe] = useState<boolean>(false);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [authView, setAuthView] = useState<
    | 'login'
    | 'force_setup'
    | 'forgot'
    | 'reset'
    | 'totp_challenge'
    | 'recovery_email'
    | 'recovery_otp'
    | 'recovery_new_totp'
  >('login');
  const [adminEmail, setAdminEmail] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [setupToken, setSetupToken] = useState('');
  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [adminChallengeToken, setAdminChallengeToken] = useState('');
  const [adminTotpCode, setAdminTotpCode] = useState('');
  const [adminRecoveryOtp, setAdminRecoveryOtp] = useState('');
  const [adminRecoveryToken, setAdminRecoveryToken] = useState('');
  const [adminRecoverySetup, setAdminRecoverySetup] = useState<TotpSetupPayload | null>(null);
  const [adminRecoveryNewCode, setAdminRecoveryNewCode] = useState('');
  const [adminOauthBusy, setAdminOauthBusy] = useState<OAuthProviderId | ''>('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>(() => resolveInitialAdminTab());
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [cmsPages, setCmsPages] = useState<CmsPostPage[]>([]);
  const [adminTeam, setAdminTeam] = useState<AdminUserProfile[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [webhookLogs, setWebhookLogs] = useState<WebhookDeliveryLog[]>([]);
  const [hposStats, setHposStats] = useState<{
    ordersCount?: number;
    productsCount?: number;
    dbSizeBytes?: number;
    engine?: string;
  } | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [envSecrets, setEnvSecrets] = useState<Record<string, boolean>>({});
  const [securityInfo, setSecurityInfo] = useState<SecurityOverviewResponse | null>(null);
  const [allowedAdminEmailsText, setAllowedAdminEmailsText] = useState('');
  const [adminTotpSetup, setAdminTotpSetup] = useState<TotpSetupPayload | null>(null);
  const [adminTotpConfirmCode, setAdminTotpConfirmCode] = useState('');
  const [otpTestEmail, setOtpTestEmail] = useState('');
  const [securityBusy, setSecurityBusy] = useState(false);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<AdminRole>('catalog_manager');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<
    'publish' | 'draft' | 'delete' | 'price_percent' | 'set_stock' | 'set_category'
  >('publish');
  const [bulkValue, setBulkValue] = useState('');
  const [runningBulk, setRunningBulk] = useState(false);

  const [subscribers, setSubscribers] = useState<ProductNotificationSubscriber[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailDispatchLog[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [phpFiles, setPhpFiles] = useState<PhpFileEntry[]>([]);
  const [selectedPhpFile, setSelectedPhpFile] = useState<string>('');
  const [copiedFile, setCopiedFile] = useState<string>('');
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [readmeModalOpen, setReadmeModalOpen] = useState(false);
  const [readmeContent, setReadmeContent] = useState('');
  const [loadingReadme, setLoadingReadme] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  function resolveNextUniqueProductSlug(rawInput: string, editingId?: string): string {
    const base = slugify(rawInput).replace(/^-+|-+$/g, '');
    if (!base) return '';
    const taken = new Set(
      products
        .filter((p) => !editingId || p.id !== editingId)
        .map((p) => String(p.slug || '').trim().toLowerCase())
        .filter(Boolean),
    );
    if (!taken.has(base.toLowerCase())) return base;
    let counter = 1;
    while (taken.has(`${base}-${counter}`.toLowerCase())) {
      counter++;
    }
    return `${base}-${counter}`;
  }

  const normalizedEditorName = form.name.trim().toLowerCase();
  const editorDuplicateNameMatches = normalizedEditorName
    ? products.filter(
        (p) => p.id !== form.id && p.name.trim().toLowerCase() === normalizedEditorName,
      )
    : [];
  const editorBaseSlugRaw = form.slug.trim() || slugify(form.name);
  const editorBaseSlugNormalized = editorBaseSlugRaw
    ? slugify(editorBaseSlugRaw).replace(/^-+|-+$/g, '')
    : '';
  const editorDuplicateSlugMatches = editorBaseSlugNormalized
    ? products.filter(
        (p) =>
          p.id !== form.id &&
          String(p.slug || '').trim().toLowerCase() === editorBaseSlugNormalized.toLowerCase(),
      )
    : [];
  const editorPredictedSavedSlug = editorBaseSlugRaw
    ? resolveNextUniqueProductSlug(editorBaseSlugRaw, form.id)
    : '';
  const editorWillAutoNumberSlug = Boolean(
    editorPredictedSavedSlug &&
      editorBaseSlugNormalized &&
      editorPredictedSavedSlug.toLowerCase() !== editorBaseSlugNormalized.toLowerCase(),
  );
  const editorHasAutoNumberedNameSlug = Boolean(
    editorDuplicateNameMatches.length > 0 &&
      form.slug &&
      /-\d+$/.test(form.slug),
  );
  const [lightboxState, setLightboxState] = useState<{
    open: boolean;
    images: string[];
    initialIndex: number;
    title: string;
  }>({open: false, images: [], initialIndex: 0, title: 'Image Preview'});
  const openAdminImageLightbox = (
    images: string[],
    initialIndex = 0,
    title = 'Product Image Preview',
  ) => {
    const clean = images.filter(Boolean);
    if (clean.length === 0) return;
    setLightboxState({open: true, images: clean, initialIndex, title});
  };
  const [offerSearchQuery, setOfferSearchQuery] = useState('');
  const [offerActiveCurrencyByRow, setOfferActiveCurrencyByRow] = useState<
    Record<string, CurrencyCode>
  >({});
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string>('');
  const [activeHeroSlideIdx, setActiveHeroSlideIdx] = useState(0);
  const [savingProduct, setSavingProduct] = useState(false);
  const [syncingShiprocketProd, setSyncingShiprocketProd] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatSubtitle, setNewCatSubtitle] = useState('');
  const [newCatImage, setNewCatImage] = useState(
    '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
  );
  const [newCatShowOnHome, setNewCatShowOnHome] = useState(true);
  const [newMenuLabel, setNewMenuLabel] = useState('');
  const [newMenuKind, setNewMenuKind] = useState<MenuItemKind>('link');
  const [newMenuType, setNewMenuType] = useState<MenuLinkType>('category');
  const [newMenuCatSlug, setNewMenuCatSlug] = useState('all');
  const [newMenuPageSlug, setNewMenuPageSlug] = useState('');
  const [newMenuExtUrl, setNewMenuExtUrl] = useState('https://');
  const [newMenuNewTab, setNewMenuNewTab] = useState(true);
  const [newMenuShortcode, setNewMenuShortcode] = useState('[cart_count label="Bag"]');
  const [newMenuButtonBg, setNewMenuButtonBg] = useState('#7A241D');
  const [newMenuButtonText, setNewMenuButtonText] = useState('#FFFFFF');
  const [newMenuButtonVariant, setNewMenuButtonVariant] = useState<'solid' | 'outline' | 'pill'>('pill');
  const [themeIndustryFilter, setThemeIndustryFilter] = useState<'all' | StoreIndustryKey>('all');
  const [themeSearchQuery, setThemeSearchQuery] = useState('');
  const [applyThemeIdentity, setApplyThemeIdentity] = useState(false);
  const [menuStyleArchFilter, setMenuStyleArchFilter] = useState('all');
  const [menuStyleSearch, setMenuStyleSearch] = useState('');
  const [sideMenuArchFilter, setSideMenuArchFilter] = useState('all');
  const [sideMenuStyleSearch, setSideMenuStyleSearch] = useState('');
  const [dragOverMenuIdx, setDragOverMenuIdx] = useState<number | null>(null);
  const [dispatchingOrderId, setDispatchingOrderId] = useState<string>('');
  const [testEmailTo, setTestEmailTo] = useState('');
  const [broadcastSubject, setBroadcastSubject] = useState(
    'Fresh Himalayan Nirakar Rudraksha Batch Now Available',
  );
  const [broadcastMessage, setBroadcastMessage] = useState(
    'Namaste,\n\nA fresh lab-certified Himalayan Rudraksha batch is now live at our store.\n\nWarm regards,\nStore Team',
  );
  const [broadcastProductId, setBroadcastProductId] = useState('all');

  const [dragHomeSectionIdx, setDragHomeSectionIdx] = useState<number | null>(null);
  const [dragCategoryIdx, setDragCategoryIdx] = useState<number | null>(null);
  const [dragMenuIdx, setDragMenuIdx] = useState<number | null>(null);
  const [expandedBuilderSectionId, setExpandedBuilderSectionId] = useState<string | null>(() => {
    try {
      return localStorage.getItem('advitya_admin_builder_section_id') || null;
    } catch {
      return null;
    }
  });
  const [quickHomeCatName, setQuickHomeCatName] = useState('');
  const [quickHomeCatSub, setQuickHomeCatSub] = useState('');

  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!feedbackMsg) return;
    const timer = window.setTimeout(() => setFeedbackMsg(''), 5500);
    return () => window.clearTimeout(timer);
  }, [feedbackMsg]);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [focusColorSectionId, setFocusColorSectionId] = useState<string | null>(null);
  const [mediaPickerState, setMediaPickerState] = useState<{
    filter: 'all' | 'image' | 'video' | 'document';
    onSelect: (url: string, mediaType?: BannerMediaType) => void;
  } | null>(null);

  const jumpToColorSection = (sectionId: string) => {
    setFocusColorSectionId(sectionId);
    setActiveTab('colors');
    setMobileSidebarOpen(false);
  };

  const openMediaPicker = (
    filter: 'all' | 'image' | 'video' | 'document',
    onSelect: (url: string, mediaType?: BannerMediaType) => void,
  ) => {
    setMediaPickerState({filter, onSelect});
  };

  const handleMediaLibraryUpdated = useCallback((mediaLibrary: MediaAssetItem[]) => {
    setSettings((prev) => (prev ? {...prev, mediaLibrary} : prev));
  }, []);

  const [adminBarLocked, setAdminBarLocked] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('advitya_admin_bar_locked');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('advitya_admin_bar_locked', adminBarLocked ? '1' : '0');
    } catch {
      // ignore storage failure
    }
  }, [adminBarLocked]);

  useEffect(() => {
    try {
      localStorage.setItem('advitya_admin_active_tab', activeTab);
    } catch {
      // ignore storage failure
    }
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('tab') !== activeTab) {
          params.set('tab', activeTab);
          window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
        }
      } catch {
        // ignore URL update issues
      }
    }
  }, [activeTab]);

  useEffect(() => {
    if (!canAccessTab(adminRole, activeTab)) {
      setActiveTab('overview');
    }
  }, [adminRole, activeTab]);

  useEffect(() => {
    try {
      if (expandedBuilderSectionId) {
        localStorage.setItem('advitya_admin_builder_section_id', expandedBuilderSectionId);
      } else {
        localStorage.removeItem('advitya_admin_builder_section_id');
      }
    } catch {
      // ignore storage failure
    }
  }, [expandedBuilderSectionId]);

  const loadAdminAuthStatus = useCallback(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((data: AdminAuthStatus) => setAuthStatus(data))
      .catch(() => setAuthStatus({mode: 'bootstrap', initialized: false, hasEmail: false}));
  }, []);

  useEffect(() => {
    loadAdminAuthStatus();
    // Auto-restore persistent 1-week / 1-month Admin browser cookie session
    fetch('/api/admin/session', {credentials: 'include'})
      .then((r) => (r.ok ? r.json() : null))
      .then((data: {authenticated?: boolean; token?: string; role?: AdminRole; email?: string} | null) => {
        if (data?.authenticated && data.token) {
          setAdminRole(data.role || 'super_admin');
          if (data.email) setAdminEmail(data.email);
          setToken(data.token);
        }
      })
      .catch(() => {});
  }, [loadAdminAuthStatus]);

  // Listen for Google / Microsoft OAuth popup callback messages for Admin role
  useEffect(() => {
    function handleAdminOAuthMessage(event: MessageEvent) {
      const origin = event.origin || '';
      const allowedOrigin =
        origin === window.location.origin ||
        origin.endsWith('.run.app') ||
        origin.includes('localhost');
      if (!allowedOrigin || !event.data || typeof event.data !== 'object') return;

      const data = event.data as {
        type?: string;
        role?: string;
        token?: string;
        email?: string;
        requiresTotp?: boolean;
        challengeToken?: string;
        error?: string;
      };

      if (data.type === 'OAUTH_AUTH_ERROR' && data.role === 'admin') {
        setAdminOauthBusy('');
        setAuthError(data.error || 'Admin SSO login failed.');
        return;
      }

      if (data.type === 'OAUTH_AUTH_SUCCESS' && data.role === 'admin') {
        setAdminOauthBusy('');
        setAuthError('');
        if (data.requiresTotp && data.challengeToken) {
          setAdminChallengeToken(data.challengeToken);
          if (data.email) setAdminEmail(data.email);
          setAdminTotpCode('');
          setAuthNotice('Enter the 6-digit code from your Admin Authenticator App.');
          setAuthView('totp_challenge');
          return;
        }
        if (data.token) {
          void fetch('/api/auth/oauth/sync-cookie', {
            method: 'POST',
            credentials: 'include',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({role: 'admin', token: data.token, rememberMe}),
          }).catch(() => {});
          setToken(data.token);
          if (data.email) setAdminEmail(data.email);
          setAuthView('login');
          loadAdminAuthStatus();
        }
      }
    }

    window.addEventListener('message', handleAdminOAuthMessage);
    return () => window.removeEventListener('message', handleAdminOAuthMessage);
  }, [loadAdminAuthStatus]);

  const fetchAdminData = useCallback(
    async (authToken: string) => {
      const headers = {Authorization: `Bearer ${authToken}`};
      const [
        prodRes,
        ordRes,
        setRes,
        notRes,
        phpRes,
        secRes,
        revRes,
        qRes,
        cpnRes,
        pgRes,
        teamRes,
        whRes,
        anaRes,
      ] = await Promise.all([
        fetch('/api/admin/products', {headers}),
        fetch('/api/admin/orders', {headers}),
        fetch('/api/admin/settings', {headers}),
        fetch('/api/admin/notifications', {headers}),
        fetch('/api/admin/php-bundle', {headers}),
        fetch('/api/admin/security', {headers}),
        fetch('/api/admin/reviews', {headers}),
        fetch('/api/admin/questions', {headers}),
        fetch('/api/admin/coupons', {headers}),
        fetch('/api/admin/pages', {headers}),
        fetch('/api/admin/team', {headers}),
        fetch('/api/admin/webhooks', {headers}),
        fetch('/api/admin/analytics', {headers}),
      ]);
      if (prodRes.status === 401) {
        setToken('');
        return;
      }
      if (prodRes.ok) {
        const pData = (await prodRes.json()) as {products: Product[]};
        setProducts(pData.products);
      }
      if (ordRes.ok) {
        const oData = (await ordRes.json()) as {orders: Order[]};
        setOrders(oData.orders);
      }
      if (setRes.ok) {
        const sData = (await setRes.json()) as {
          settings: StoreSettings;
          envSecretsConfigured: Record<string, boolean>;
        };
        setSettings(sData.settings);
        setAllowedAdminEmailsText((sData.settings.auth?.allowedAdminEmails || []).join(', '));
        setEnvSecrets(sData.envSecretsConfigured || {});
      }
      if (notRes.ok) {
        const nData = (await notRes.json()) as {
          subscribers: ProductNotificationSubscriber[];
          emailLogs: EmailDispatchLog[];
          inquiries?: ContactInquiry[];
        };
        setSubscribers(nData.subscribers);
        setEmailLogs(nData.emailLogs);
        setInquiries(nData.inquiries || []);
      }
      if (phpRes.ok) {
        const phData = (await phpRes.json()) as {files: PhpFileEntry[]};
        setPhpFiles(phData.files);
        if (phData.files.length > 0 && !selectedPhpFile) {
          setSelectedPhpFile(phData.files[0].filename);
        }
      }
      if (secRes.ok) {
        const secData = (await secRes.json()) as SecurityOverviewResponse;
        setSecurityInfo(secData);
      }
      if (revRes.ok) {
        const revData = (await revRes.json()) as {reviews: ProductReview[]};
        setReviews(revData.reviews || []);
      }
      if (qRes.ok) {
        const qData = (await qRes.json()) as {questions: ProductQuestion[]};
        setQuestions(qData.questions || []);
      }
      if (cpnRes.ok) {
        const cpnData = (await cpnRes.json()) as {coupons: Coupon[]};
        setCoupons(cpnData.coupons || []);
      }
      if (pgRes.ok) {
        const pgData = (await pgRes.json()) as {pages: CmsPostPage[]};
        setCmsPages(pgData.pages || []);
      }
      if (teamRes.ok) {
        const teamData = (await teamRes.json()) as {adminUsers: AdminUserProfile[]};
        setAdminTeam(teamData.adminUsers || []);
      }
      if (whRes.ok) {
        const whData = (await whRes.json()) as {
          webhooks: WebhookConfig[];
          logs: WebhookDeliveryLog[];
          hpos: {ordersCount?: number; productsCount?: number; dbSizeBytes?: number; engine?: string};
        };
        setWebhooks(whData.webhooks || []);
        setWebhookLogs(whData.logs || []);
        setHposStats(whData.hpos || null);
      }
      if (anaRes.ok) {
        const anaData = (await anaRes.json()) as AnalyticsPayload;
        setAnalytics(anaData);
      }
    },
    [selectedPhpFile],
  );

  useEffect(() => {
    if (token) {
      void fetchAdminData(token);
    }
  }, [token, fetchAdminData]);

  async function startAdminOAuthPopup(provider: OAuthProviderId) {
    setAuthError('');
    setAuthNotice('');
    setAdminOauthBusy(provider);
    const provLabel = OAUTH_PROVIDER_META.find((m) => m.id === provider)?.label || provider;
    try {
      const res = await fetch(`/api/auth/oauth/url?provider=${provider}&role=admin`);
      const data = (await res.json()) as {url?: string; error?: string};
      if (!res.ok || !data.url) {
        setAdminOauthBusy('');
        setAuthError(
          data.error || `${provLabel} Admin SSO is currently unavailable.`,
        );
        return;
      }
      const popup = window.open(
        data.url,
        `advitya_admin_${provider}_oauth`,
        'width=520,height=650,scrollbars=yes,resizable=yes',
      );
      if (!popup) {
        setAdminOauthBusy('');
        setAuthError('Popup was blocked. Please allow popups for Admin SSO sign-in.');
        return;
      }
      const timer = window.setInterval(() => {
        if (popup.closed) {
          window.clearInterval(timer);
          setAdminOauthBusy((curr) => (curr === provider ? '' : curr));
        }
      }, 600);
    } catch {
      setAdminOauthBusy('');
      setAuthError('Network error initiating Admin SSO.');
    }
  }

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    try {
      const isBootstrap = authStatus && !authStatus.initialized;
      const endpoint = isBootstrap ? '/api/admin/bootstrap' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          email: adminEmail.trim(),
          password: passcodeInput,
          passcode: passcodeInput,
          rememberMe,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        role?: AdminRole;
        requiresTotp?: boolean;
        requiresSetup?: boolean;
        setupToken?: string;
        challengeToken?: string;
        email?: string;
        message?: string;
        error?: string;
      };
      if (res.ok && data.requiresSetup && data.setupToken) {
        setSetupToken(data.setupToken);
        setSetupName('');
        setSetupEmail('');
        setSetupPassword('');
        setSetupConfirmPassword('');
        setPasscodeInput('');
        setAuthNotice(
          data.message ||
            'First-time demo login verified. Create your permanent Admin account now — demo@demo.com will be deleted immediately after.',
        );
        setAuthView('force_setup');
        return;
      }
      if (res.ok && data.requiresTotp && data.challengeToken) {
        setAdminChallengeToken(data.challengeToken);
        if (data.email) setAdminEmail(data.email);
        setAdminTotpCode('');
        setAuthNotice(data.message || 'Enter the 6-digit code from your Admin Authenticator App.');
        setAuthView('totp_challenge');
        return;
      }
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      const nextRole = data.role || 'super_admin';
      setAdminRole(nextRole);
      setActiveTab((prev) => (canAccessTab(nextRole, prev) ? prev : 'overview'));
      setToken(data.token);
      setPasscodeInput('');
      loadAdminAuthStatus();
    } catch {
      setAuthError('Could not connect to admin authentication service.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleForceAdminSetup(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    const trimmedEmail = setupEmail.trim().toLowerCase();
    if (trimmedEmail === 'demo@demo.com') {
      setAuthError('You must replace demo@demo.com with your own Admin Email ID.');
      return;
    }
    if (setupPassword.trim().length < 8) {
      setAuthError('Choose a strong password of at least 8 characters.');
      return;
    }
    if (setupPassword.trim().toLowerCase() === 'demo') {
      setAuthError('You cannot reuse the temporary demo password.');
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setAuthError('New password and confirm password do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/complete-initial-setup', {
        method: 'POST',
        credentials: 'include',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          setupToken,
          name: setupName.trim() || 'Super Admin',
          email: trimmedEmail,
          password: setupPassword,
          confirmPassword: setupConfirmPassword,
          rememberMe,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        email?: string;
        role?: AdminRole;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not create permanent Admin account.');
        return;
      }
      setSetupToken('');
      setSetupPassword('');
      setSetupConfirmPassword('');
      setAdminEmail(data.email || trimmedEmail);
      setAdminRole(data.role || 'super_admin');
      setAuthView('login');
      setAuthStatus((prev) => ({
        ...(prev || {mode: 'configured', initialized: true, hasEmail: true}),
        mode: 'configured',
        initialized: true,
        demoActive: false,
        hasEmail: true,
      }));
      setToken(data.token);
      loadAdminAuthStatus();
    } catch {
      setAuthError('Could not connect to admin setup service.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleAdminTotpChallenge(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/totp/verify-login', {
        method: 'POST',
        credentials: 'include',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          challengeToken: adminChallengeToken,
          code: adminTotpCode.trim(),
          rememberMe,
        }),
      });
      const data = (await res.json()) as {token?: string; role?: AdminRole; error?: string};
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect 6-digit Authenticator App code.');
        return;
      }
      const nextRole = data.role || 'super_admin';
      setAdminRole(nextRole);
      setActiveTab((prev) => (canAccessTab(nextRole, prev) ? prev : 'overview'));
      setToken(data.token);
      setAdminChallengeToken('');
      setAdminTotpCode('');
      setAuthView('login');
      loadAdminAuthStatus();
    } catch {
      setAuthError('Network error while verifying Authenticator code.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleAdminRecoverySendOtp(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/totp/recovery/send-otp', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: adminEmail.trim(), role: 'admin'}),
      });
      const data = (await res.json()) as {message?: string; error?: string};
      if (!res.ok) {
        setAuthError(data.error || 'Could not send Admin recovery OTP.');
        return;
      }
      setAdminRecoveryOtp('');
      setAuthNotice(
        data.message || 'Check your admin inbox for the 6-digit Authenticator recovery OTP.',
      );
      setAuthView('recovery_otp');
    } catch {
      setAuthError('Network error requesting Admin Email OTP.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleAdminRecoveryVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/totp/recovery/verify-otp', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          email: adminEmail.trim(),
          role: 'admin',
          otp: adminRecoveryOtp.trim(),
        }),
      });
      const data = (await res.json()) as {
        recoveryToken?: string;
        setup?: TotpSetupPayload;
        error?: string;
      };
      if (!res.ok || !data.recoveryToken || !data.setup) {
        setAuthError(data.error || 'Invalid or expired Admin Email OTP.');
        return;
      }
      setAdminRecoveryToken(data.recoveryToken);
      setAdminRecoverySetup(data.setup);
      setAdminRecoveryNewCode('');
      setAuthNotice(
        'Email verified & lost authenticator cleared. Scan this new QR code in your Authenticator App.',
      );
      setAuthView('recovery_new_totp');
    } catch {
      setAuthError('Network error verifying Admin Email OTP.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleAdminRecoveryComplete(skipNewSetup: boolean) {
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/totp/recovery/complete', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          recoveryToken: adminRecoveryToken,
          code: adminRecoveryNewCode.trim(),
          skipNewSetup,
        }),
      });
      const data = (await res.json()) as {token?: string; error?: string};
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Enter a valid 6-digit code from your new Authenticator App.');
        return;
      }
      setToken(data.token);
      setAdminRecoveryToken('');
      setAdminRecoverySetup(null);
      setAdminRecoveryNewCode('');
      setAdminChallengeToken('');
      setAuthView('login');
      loadAdminAuthStatus();
    } catch {
      setAuthError('Network error completing Admin Authenticator recovery.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleAdminForgotPassword(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/forgot-password', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: adminEmail.trim()}),
      });
      const data = (await res.json()) as {message?: string; error?: string};
      if (!res.ok) {
        setAuthError(data.error || 'Unable to process password reset request.');
        return;
      }
      setAuthNotice(
        data.message || 'If that admin email matches, a 6-digit reset code was sent.',
      );
      setAuthView('reset');
    } catch {
      setAuthError('Network error while requesting reset code.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleAdminResetPassword(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/reset-password', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          email: adminEmail.trim(),
          otp: resetOtp.trim(),
          newPassword: resetNewPassword,
        }),
      });
      const data = (await res.json()) as {token?: string; error?: string};
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Password reset failed.');
        return;
      }
      setToken(data.token);
      setResetOtp('');
      setResetNewPassword('');
      setAuthView('login');
      setAuthStatus({mode: 'configured', initialized: true, hasEmail: true});
    } catch {
      setAuthError('Network error while resetting password.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function uploadServerMedia(
    file: File,
  ): Promise<{url: string; mediaType: BannerMediaType} | null> {
    const dataUrl = await readFileAsDataUrlSafe(
      file,
      file.type.startsWith('video/') ? 20 : 12,
    );
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({filename: file.name, dataBase64: dataUrl}),
    });
    const result = (await res.json()) as {
      url?: string;
      mediaType?: BannerMediaType;
      error?: string;
    };
    if (!res.ok || !result.url) {
      setErrorMsg(result.error || 'Media upload failed.');
      return null;
    }
    return {
      url: result.url,
      mediaType: result.mediaType || (file.type.startsWith('video/') ? 'video' : 'image'),
    };
  }

  async function uploadServerImage(file: File): Promise<string | null> {
    const uploaded = await uploadServerMedia(file);
    return uploaded ? uploaded.url : null;
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploadingImage(true);
    try {
      const uploadedUrl = await uploadServerImage(file);
      if (uploadedUrl) {
        setForm((prev) => ({...prev, imageUrl: uploadedUrl}));
        setFeedbackMsg('Product picture uploaded to server storage.');
      }
    } catch {
      setErrorMsg('Failed to process selected image file.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  }

  async function handleCmsImageUpload(
    targetKey: string,
    e: ChangeEvent<HTMLInputElement>,
    onSuccess: (url: string) => void,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploadingTarget(targetKey);
    try {
      const uploadedUrl = await uploadServerImage(file);
      if (uploadedUrl) {
        onSuccess(uploadedUrl);
        setFeedbackMsg('Media uploaded. Click "Save Homepage Changes" / "Save Category" to publish.');
      }
    } catch {
      setErrorMsg('Failed to upload media file.');
    } finally {
      setUploadingTarget('');
    }
  }

  async function handleCmsMediaUpload(
    targetKey: string,
    e: ChangeEvent<HTMLInputElement>,
    onSuccess: (url: string, mediaType: BannerMediaType) => void,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploadingTarget(targetKey);
    try {
      const uploaded = await uploadServerMedia(file);
      if (uploaded) {
        onSuccess(uploaded.url, uploaded.mediaType);
        setFeedbackMsg(
          `${uploaded.mediaType === 'video' ? 'Banner video' : 'Banner image'} uploaded. Save changes to publish.`,
        );
      }
    } catch {
      setErrorMsg('Failed to upload banner media.');
    } finally {
      setUploadingTarget('');
    }
  }

  function startNewProduct() {
    try {
      localStorage.setItem('advitya_admin_editing_product_id', '__new__');
    } catch {
      // ignore storage error
    }
    setForm({...EMPTY_FORM, sku: `ADV-${Math.floor(100 + Math.random() * 899)}`});
    setSlugManuallyEdited(false);
    setOfferSearchQuery('');
    setOfferActiveCurrencyByRow({});
    setFeedbackMsg('');
    setErrorMsg('');
    setActiveTab('editor');
  }

  function startEditProduct(product: Product) {
    try {
      localStorage.setItem('advitya_admin_editing_product_id', product.id);
    } catch {
      // ignore storage error
    }
    setSlugManuallyEdited(Boolean(product.slug && product.slug !== slugify(product.name)));
    setOfferSearchQuery('');
    setOfferActiveCurrencyByRow({});
    setForm({
      id: product.id,
      name: product.name,
      slug: product.slug,
      customPermalink: product.customPermalink || '',
      sku: product.sku,
      category: product.category,
      productType: product.productType || 'simple',
      tagsText: (product.tags || []).join(', '),
      attributes: normalizeProductAttributesForEditor(product.attributes),
      groupedProductIds: product.groupedProductIds || [],
      externalUrl: product.externalUrl || '',
      externalButtonText: product.externalButtonText || 'Buy on Partner Store',
      digitalFileUrl: product.digitalFileUrl || '',
      downloadLimit: String(product.downloadLimit ?? 3),
      downloadExpiryDays: String(product.downloadExpiryDays ?? 30),
      regularPrice: String(product.regularPrice),
      salePrice: String(product.salePrice),
      stock: String(product.stock),
      lowStockThreshold: String(product.lowStockThreshold ?? 5),
      outOfStockThreshold: String(product.outOfStockThreshold ?? 0),
      backorderMode: product.backorderMode || 'deny',
      weightKg: String(product.weightKg ?? 0.35),
      shippingClass: product.shippingClass || '',
      taxClass: product.taxClass || 'standard',
      taxMode: product.taxMode || 'inclusive',
      upsellProductIds: product.upsellProductIds || [],
      crossSellProductIds: product.crossSellProductIds || [],
      seoMetaTitle: product.seoMetaTitle || '',
      seoMetaDescription: product.seoMetaDescription || '',
      seoFocusKeyword: product.seoFocusKeyword || '',
      origin: product.origin,
      weightOrSize: product.weightOrSize,
      badge: product.badge,
      shortDescription: product.shortDescription,
      description: product.description,
      ritualNote: product.ritualNote,
      imageUrl: product.imageUrl,
      imageMotion: product.imageMotion
        ? {...DEFAULT_IMAGE_MOTION, ...product.imageMotion}
        : {...DEFAULT_IMAGE_MOTION},
      galleryUrls: product.galleryUrls || [],
      floatingIcons: product.floatingIcons
        ? {
            ...DEFAULT_FLOATING_ICONS_CONFIG,
            ...product.floatingIcons,
            iconIds: Array.isArray(product.floatingIcons.iconIds)
              ? [...product.floatingIcons.iconIds]
              : DEFAULT_FLOATING_ICONS_CONFIG.iconIds,
          }
        : {...DEFAULT_FLOATING_ICONS_CONFIG},
      prepaidBonusEligible: false,
      productOffers: Array.isArray(product.productOffers)
        ? product.productOffers.map((o) => ({
            ...o,
            currencyPrices: o.currencyPrices ? {...o.currencyPrices} : {},
          }))
        : [],
      featured: product.featured,
      countdownEnabled: Boolean(product.countdownEnabled),
      countdownLabel: product.countdownLabel || 'Sacred Offer Ends In',
      countdownEndsAt: product.countdownEndsAt || '',
      shiprocketSync: {
        enabled: product.shiprocketSync?.enabled !== false,
        hsnCode: product.shiprocketSync?.hsnCode || '71179090',
        lengthCm: product.shiprocketSync?.lengthCm ?? settings?.shiprocket?.defaultLengthCm ?? 15,
        breadthCm: product.shiprocketSync?.breadthCm ?? settings?.shiprocket?.defaultBreadthCm ?? 12,
        heightCm: product.shiprocketSync?.heightCm ?? settings?.shiprocket?.defaultHeightCm ?? 8,
        shiprocketProductId: product.shiprocketSync?.shiprocketProductId || '',
        lastSyncedAt: product.shiprocketSync?.lastSyncedAt || '',
        syncStatus: product.shiprocketSync?.syncStatus || 'not_synced',
      },
      sizeChartId: product.sizeChartId || '',
      sizeChart: product.sizeChart,
      specTemplateId: product.specTemplateId || '',
      customSpecs: (product.customSpecs || []).map((s) => ({...s})),
      customTabs: (product.customTabs || []).map((t) => ({
        ...t,
        enabled: t.enabled !== false,
        specs: (t.specs || []).map((s) => ({...s})),
      })),
      productTabsConfig: {
        layout: product.productTabsConfig?.layout || 'default',
        significance: {
          title: product.productTabsConfig?.significance?.title || 'Sacred Significance',
          enabled: product.productTabsConfig?.significance?.enabled !== false,
          deleted: Boolean(product.productTabsConfig?.significance?.deleted),
        },
        specs: {
          title: product.productTabsConfig?.specs?.title || 'Specifications & Tags',
          enabled: product.productTabsConfig?.specs?.enabled !== false,
          deleted: Boolean(product.productTabsConfig?.specs?.deleted),
        },
        vidhi: {
          title: product.productTabsConfig?.vidhi?.title || 'Wearing Vidhi',
          enabled: product.productTabsConfig?.vidhi?.enabled !== false,
          deleted: Boolean(product.productTabsConfig?.vidhi?.deleted),
        },
      },
      showAddToCartOverride: product.showAddToCartOverride || 'inherit',
      showBuyNowOverride: product.showBuyNowOverride || 'inherit',
      productPageStyleId: product.productPageStyleId ? String(product.productPageStyleId) : '',
      productReviewStyleId: product.productReviewStyleId
        ? String(product.productReviewStyleId)
        : '',
      productDescriptionStyleId: product.productDescriptionStyleId
        ? String(product.productDescriptionStyleId)
        : '',
      status: product.status,
      variants:
        product.variants.length > 0
          ? product.variants.map((v) => ({...v, enabled: v.enabled !== false}))
          : [{id: 'var-1', label: 'Standard Edition', priceDelta: 0, galleryUrls: [], enabled: true}],
    });
    setFeedbackMsg('');
    setErrorMsg('');
    setActiveTab('editor');
  }

  useEffect(() => {
    if (activeTab !== 'editor' || form.id || products.length === 0) return;
    try {
      const savedProdId = localStorage.getItem('advitya_admin_editing_product_id');
      if (!savedProdId || savedProdId === '__new__') return;
      const found = products.find((p) => p.id === savedProdId);
      if (found) {
        startEditProduct(found);
      }
    } catch {
      // ignore storage issues
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, products]);

  async function handleSaveProduct(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setFeedbackMsg('');
    setSavingProduct(true);
    try {
      const cleanedAttributes = form.attributes
        .filter((a) => a.name.trim())
        .map((a) => {
          const cleanTerms = getAttrTermsList(a)
            .map((t) => ({...t, label: t.label.trim()}))
            .filter((t) => t.label);
          return {
            name: a.name.trim(),
            options: cleanTerms.map((t) => t.label),
            terms: cleanTerms,
            usedForVariations: a.usedForVariations !== false,
            visibleInSpecs: a.visibleInSpecs !== false,
            displayStyle: a.displayStyle || 'swatch_dropdown',
            sizeChart: a.sizeChart,
          };
        });
      const payload = {
        name: form.name,
        slug: form.slug || slugify(form.name),
        customPermalink: form.customPermalink.trim() || undefined,
        sku: form.sku,
        category: form.category,
        productType: form.productType,
        tags: form.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        attributes: cleanedAttributes,
        groupedProductIds: form.groupedProductIds,
        externalUrl: form.externalUrl,
        externalButtonText: form.externalButtonText,
        digitalFileUrl: form.digitalFileUrl,
        downloadLimit: Number(form.downloadLimit || 3),
        downloadExpiryDays: Number(form.downloadExpiryDays || 30),
        regularPrice: Number(form.regularPrice),
        salePrice: Number(form.salePrice),
        stock: Number(form.stock),
        lowStockThreshold: Number(form.lowStockThreshold || 5),
        outOfStockThreshold: Number(form.outOfStockThreshold || 0),
        backorderMode: form.backorderMode,
        weightKg: Number(form.weightKg || 0.35),
        shippingClass: form.shippingClass,
        taxClass: form.taxClass,
        taxMode: form.taxMode,
        upsellProductIds: form.upsellProductIds,
        crossSellProductIds: form.crossSellProductIds,
        seoMetaTitle: form.seoMetaTitle,
        seoMetaDescription: form.seoMetaDescription,
        seoFocusKeyword: form.seoFocusKeyword,
        origin: form.origin,
        weightOrSize: form.weightOrSize,
        badge: form.badge,
        shortDescription: form.shortDescription,
        description: form.description,
        ritualNote: form.ritualNote,
        imageUrl: form.imageUrl,
        imageMotion: form.imageMotion,
        galleryUrls: form.galleryUrls,
        floatingIcons: form.floatingIcons,
        prepaidBonusEligible: false,
        productOffers: form.productOffers,
        featured: form.featured,
        countdownEnabled: form.countdownEnabled,
        countdownLabel: form.countdownLabel,
        countdownEndsAt: form.countdownEndsAt,
        shiprocketSync: form.shiprocketSync,
        sizeChartId: form.sizeChartId || undefined,
        sizeChart: form.sizeChart,
        specTemplateId: form.specTemplateId || undefined,
        customSpecs: form.customSpecs
          .map((s, idx) => ({
            id: s.id || `cspec-${Date.now().toString(36)}-${idx}`,
            label: s.label.trim(),
            value: s.value.trim(),
          }))
          .filter((s) => s.label),
        customTabs: form.customTabs
          .map((t) => ({
            id: t.id,
            title: t.title.trim(),
            content: t.content.trim(),
            enabled: t.enabled !== false,
            specs: (t.specs || [])
              .map((sp, spIdx) => ({
                id: sp.id || `tspec-${Date.now().toString(36)}-${spIdx}`,
                label: sp.label.trim(),
                value: sp.value.trim(),
              }))
              .filter((sp) => sp.label),
          }))
          .filter((t) => t.title || t.content || t.specs.length > 0),
        productTabsConfig: form.productTabsConfig,
        showAddToCartOverride: form.showAddToCartOverride,
        showBuyNowOverride: form.showBuyNowOverride,
        productPageStyleId: form.productPageStyleId ? Number(form.productPageStyleId) : undefined,
        productReviewStyleId: form.productReviewStyleId
          ? Number(form.productReviewStyleId)
          : undefined,
        productDescriptionStyleId: form.productDescriptionStyleId
          ? Number(form.productDescriptionStyleId)
          : undefined,
        status: form.status,
        variants: form.variants,
      };
      const savedScrollY = window.scrollY;
      const isEdit = Boolean(form.id);
      const res = await fetch(
        isEdit ? `/api/admin/products/${form.id}` : '/api/admin/products',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        },
      );
      const data = (await res.json()) as {
        product?: Product;
        slugAdjusted?: boolean;
        duplicateNameCount?: number;
        error?: string;
      };
      if (!res.ok || !data.product) {
        setErrorMsg(data.error || 'Could not save product.');
        return;
      }
      // Stay on the exact same Product Editor screen synced with the saved record
      startEditProduct(data.product);
      await fetchAdminData(token);
      onCatalogUpdated();
      const baseSaveMsg = isEdit
        ? `Updated "${data.product.name}" in catalog.`
        : `Published "${data.product.name}" to storefront.`;
      const slugNote = data.slugAdjusted
        ? ` URL slug auto-numbered to "/product/${data.product.slug}" to avoid duplicate URLs.`
        : data.duplicateNameCount
          ? ` Saved with unique URL slug "/product/${data.product.slug}" (${data.duplicateNameCount} other item(s) share this name).`
          : '';
      setFeedbackMsg(`${baseSaveMsg}${slugNote}`);
      window.requestAnimationFrame(() => {
        window.scrollTo({top: savedScrollY, behavior: 'instant'});
      });
    } catch {
      setErrorMsg('Network error while saving product.');
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleSyncSingleProductShiprocket() {
    if (!form.id) return;
    setErrorMsg('');
    setFeedbackMsg('');
    setSyncingShiprocketProd(true);
    try {
      const res = await fetch(`/api/admin/products/${form.id}/shiprocket-sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = (await res.json()) as {
        product?: Product;
        syncedLive?: boolean;
        shiprocketProductId?: string;
        error?: string;
      };
      if (!res.ok || !data.product) {
        setErrorMsg(data.error || 'Shiprocket product sync failed.');
        return;
      }
      setForm((prev) => ({
        ...prev,
        shiprocketSync: {
          enabled: data.product!.shiprocketSync?.enabled !== false,
          hsnCode: data.product!.shiprocketSync?.hsnCode || prev.shiprocketSync.hsnCode,
          lengthCm: data.product!.shiprocketSync?.lengthCm ?? prev.shiprocketSync.lengthCm,
          breadthCm: data.product!.shiprocketSync?.breadthCm ?? prev.shiprocketSync.breadthCm,
          heightCm: data.product!.shiprocketSync?.heightCm ?? prev.shiprocketSync.heightCm,
          shiprocketProductId: data.product!.shiprocketSync?.shiprocketProductId || '',
          lastSyncedAt: data.product!.shiprocketSync?.lastSyncedAt || '',
          syncStatus: data.product!.shiprocketSync?.syncStatus || 'queued',
        },
      }));
      await fetchAdminData(token);
      onCatalogUpdated();
      setFeedbackMsg(
        data.syncedLive
          ? `Synced "${data.product.name}" live to Shiprocket (${data.shiprocketProductId}).`
          : `Queued "${data.product.name}" for Shiprocket sync (${data.shiprocketProductId}).`,
      );
    } catch {
      setErrorMsg('Network error during Shiprocket product sync.');
    } finally {
      setSyncingShiprocketProd(false);
    }
  }

  async function handleDeleteProduct(product: Product) {
    setErrorMsg('');
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
    });
    if (res.ok) {
      await fetchAdminData(token);
      onCatalogUpdated();
      setFeedbackMsg(`Deleted "${product.name}".`);
    }
  }

  async function handleBulkProductAction() {
    if (selectedProductIds.length === 0) return;
    setRunningBulk(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/products/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productIds: selectedProductIds,
          action: bulkAction,
          value: bulkValue,
        }),
      });
      const data = (await res.json()) as {affected?: number; error?: string};
      if (!res.ok) {
        setErrorMsg(data.error || 'Bulk action failed.');
        return;
      }
      setSelectedProductIds([]);
      setBulkValue('');
      await fetchAdminData(token);
      onCatalogUpdated();
      setFeedbackMsg(`Bulk action (${bulkAction}) applied to ${data.affected || 0} product(s).`);
    } finally {
      setRunningBulk(false);
    }
  }

  async function handleImportProductsCsv(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const csvText = await readFileAsTextSafe(file, 15);
      const res = await fetch('/api/admin/products/import.csv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({csv: csvText}),
      });
      const data = (await res.json()) as {created?: number; updated?: number; error?: string};
      if (!res.ok) {
        setErrorMsg(data.error || 'Product CSV import failed.');
        return;
      }
      await fetchAdminData(token);
      onCatalogUpdated();
      setFeedbackMsg(`Products CSV imported: ${data.created || 0} created, ${data.updated || 0} updated.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to read product CSV file.');
    } finally {
      e.target.value = '';
    }
  }

  async function handleDuplicateProduct(product: Product) {
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      const res = await fetch(`/api/admin/products/${product.id}/duplicate`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {product?: Product; error?: string};
      if (!res.ok || !data.product) {
        setErrorMsg(data.error || 'Could not duplicate product.');
        return;
      }
      await fetchAdminData(token);
      onCatalogUpdated();
      setFeedbackMsg(`Duplicated "${product.name}" as "${data.product.name}".`);
    } catch {
      setErrorMsg('Network error duplicating product.');
    }
  }

  async function handleCreateAdminUser(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setCreatingAdmin(true);
    try {
      const res = await fetch('/api/admin/team', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newAdminName,
          email: newAdminEmail,
          password: newAdminPassword,
          role: newAdminRole,
        }),
      });
      const data = (await res.json()) as {adminUser?: AdminUserProfile; error?: string};
      if (!res.ok || !data.adminUser) {
        setErrorMsg(data.error || 'Could not add admin team user.');
        return;
      }
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      await fetchAdminData(token);
      setFeedbackMsg(`Created ${data.adminUser.role.replace('_', ' ')} profile for ${data.adminUser.email}.`);
    } finally {
      setCreatingAdmin(false);
    }
  }

  async function handleUpdateAdminTeam(id: string, patch: {active?: boolean; role?: AdminRole}) {
    setErrorMsg('');
    const res = await fetch(`/api/admin/team/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await fetchAdminData(token);
      setFeedbackMsg('Updated admin team profile.');
    }
  }

  async function handleDeleteAdminTeam(id: string) {
    setErrorMsg('');
    const res = await fetch(`/api/admin/team/${id}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
    });
    if (res.ok) {
      await fetchAdminData(token);
      setFeedbackMsg('Removed admin user.');
    }
  }

  async function handleOrderStatusChange(orderId: string, status: OrderStatus) {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({status}),
    });
    if (res.ok) {
      await fetchAdminData(token);
    }
  }

  async function handleDispatchShiprocket(orderId: string) {
    setDispatchingOrderId(orderId);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/shiprocket`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        setErrorMsg(data.error || 'Failed to schedule Shiprocket dispatch.');
        return;
      }
      await fetchAdminData(token);
      setFeedbackMsg(
        `Shiprocket AWB ${data.order.shipment?.awbCode} generated for ${data.order.orderNumber}.`,
      );
    } finally {
      setDispatchingOrderId('');
    }
  }

  async function handleSaveSettings(nextSettings: StoreSettings) {
    const savedScrollY = window.scrollY;
    setSavingSettings(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(nextSettings),
      });
      if (res.ok) {
        const data = (await res.json()) as {settings: StoreSettings};
        setSettings(data.settings);
        setRuntimeCustomShortcodes(data.settings.customShortcodes);
        onCatalogUpdated();
        setFeedbackMsg('Store settings saved.');
        window.requestAnimationFrame(() => {
          window.scrollTo({top: savedScrollY, behavior: 'instant'});
        });
      } else {
        const errData = (await res.json().catch(() => ({}))) as {error?: string};
        setErrorMsg(errData.error || 'Failed to save store settings.');
      }
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleClearCache() {
    setClearingCache(true);
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      const res = await fetch('/api/admin/clear-cache', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        clearedImageFiles?: number;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'Failed to clear website cache.');
        return;
      }
      if (typeof window !== 'undefined' && 'caches' in window && window.caches) {
        try {
          const keys = await window.caches.keys();
          await Promise.all(keys.map((k) => window.caches.delete(k)));
        } catch {
          // ignore browser Cache Storage errors
        }
      }
      await fetchAdminData(token);
      onCatalogUpdated();
      setFeedbackMsg(
        data.message ||
          'Cache cleared. Storefront will now show the latest saved changes.',
      );
    } catch {
      setErrorMsg('Network error while clearing cache.');
    } finally {
      setClearingCache(false);
    }
  }

  async function handleCreateCategory(e: FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const savedScrollY = window.scrollY;
    setSavingCategory(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify((() => {
          const parsedSlug = parseUnifiedSlugPermalink(newCatSlug, slugify(newCatName.trim()));
          return {
            name: newCatName.trim(),
            slug: parsedSlug.slug || slugify(newCatName.trim()),
            customPermalink: parsedSlug.customPermalink || undefined,
            subtitle: newCatSubtitle.trim() || `Handcrafted ${newCatName.trim()} offerings`,
            imageUrl: newCatImage.trim(),
            showOnHome: newCatShowOnHome,
          };
        })()),
      });
      const data = (await res.json()) as {category?: CategoryHighlight; error?: string};
      if (!res.ok || !data.category) {
        setErrorMsg(data.error || 'Could not create category.');
        return;
      }
      setNewCatName('');
      setNewCatSlug('');
      setNewCatSubtitle('');
      await fetchAdminData(token);
      onCatalogUpdated();
      setFeedbackMsg(`Created category "${data.category.name}" with split & full banners.`);
      window.requestAnimationFrame(() => {
        window.scrollTo({top: savedScrollY, behavior: 'instant'});
      });
    } finally {
      setSavingCategory(false);
    }
  }

  async function handleUpdateCategory(cat: CategoryHighlight) {
    const savedScrollY = window.scrollY;
    setSavingCategory(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(cat),
      });
      const data = (await res.json()) as {category?: CategoryHighlight; error?: string};
      if (!res.ok || !data.category) {
        setErrorMsg(data.error || 'Failed to update category.');
        return;
      }
      await fetchAdminData(token);
      onCatalogUpdated();
      setFeedbackMsg(`Saved "${data.category.name}" and its storefront banners.`);
      window.requestAnimationFrame(() => {
        window.scrollTo({top: savedScrollY, behavior: 'instant'});
      });
    } finally {
      setSavingCategory(false);
    }
  }

  async function handleDeleteCategory(cat: CategoryHighlight) {
    const savedScrollY = window.scrollY;
    setErrorMsg('');
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
    });
    const data = (await res.json()) as {error?: string};
    if (!res.ok) {
      setErrorMsg(data.error || 'Could not delete category.');
      return;
    }
    await fetchAdminData(token);
    onCatalogUpdated();
    setFeedbackMsg(`Deleted category "${cat.name}".`);
    window.requestAnimationFrame(() => {
      window.scrollTo({top: savedScrollY, behavior: 'instant'});
    });
  }

  async function handleDuplicateCategory(cat: CategoryHighlight) {
    const savedScrollY = window.scrollY;
    setSavingCategory(true);
    setErrorMsg('');
    try {
      const suffix = Date.now().toString().slice(-4);
      const copyName = `${cat.name} (Copy)`;
      const copySlug = `${cat.slug}-copy-${suffix}`;
      const createRes = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: copyName,
          slug: copySlug,
          subtitle: cat.subtitle,
          imageUrl: cat.imageUrl,
          showOnHome: cat.showOnHome,
        }),
      });
      const createData = (await createRes.json()) as {category?: CategoryHighlight; error?: string};
      if (!createRes.ok || !createData.category) {
        setErrorMsg(createData.error || 'Could not duplicate category.');
        return;
      }
      await fetch(`/api/admin/categories/${createData.category.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...cat,
          id: createData.category.id,
          name: copyName,
          slug: copySlug,
          customPermalink: cat.customPermalink ? `${cat.customPermalink}-copy-${suffix}` : '',
        }),
      });
      await fetchAdminData(token);
      onCatalogUpdated();
      setFeedbackMsg(`Duplicated category "${cat.name}" as "${copyName}".`);
      window.requestAnimationFrame(() => {
        window.scrollTo({top: savedScrollY, behavior: 'instant'});
      });
    } finally {
      setSavingCategory(false);
    }
  }

  function moveMenuItem(index: number, delta: -1 | 1) {
    if (!settings) return;
    const target = index + delta;
    if (target < 0 || target >= settings.menu.length) return;
    const nextMenu = [...settings.menu];
    const [removed] = nextMenu.splice(index, 1);
    nextMenu.splice(target, 0, removed);
    setSettings({...settings, menu: nextMenu});
  }

  function handleAddMenuItem(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    if (newMenuKind !== 'shortcode' && !newMenuLabel.trim()) {
      setErrorMsg('Please enter a menu label.');
      return;
    }
    if (newMenuKind === 'shortcode' && !newMenuShortcode.trim()) {
      setErrorMsg('Please enter a shortcode string such as [cart_count label="Bag"].');
      return;
    }
    if (
      newMenuKind !== 'shortcode' &&
      newMenuType === 'external' &&
      !/^https?:\/\//i.test(newMenuExtUrl.trim())
    ) {
      setErrorMsg('External link URL must begin with https:// or http://');
      return;
    }
    setErrorMsg('');
    const nextItem = {
      id: `menu-${Date.now().toString().slice(-6)}`,
      label: newMenuLabel.trim() || (newMenuKind === 'shortcode' ? 'Shortcode Action' : 'Menu Item'),
      itemKind: newMenuKind,
      linkType: newMenuType,
      categorySlug: newMenuType === 'category' ? newMenuCatSlug || 'all' : undefined,
      pageSlug: newMenuType === 'page' ? newMenuPageSlug || cmsPages[0]?.slug || '' : undefined,
      externalUrl: newMenuType === 'external' ? newMenuExtUrl.trim() : undefined,
      openInNewTab: newMenuType === 'external' ? newMenuNewTab : undefined,
      shortcode: newMenuKind === 'shortcode' ? newMenuShortcode.trim() : undefined,
      buttonBgColor: newMenuKind === 'button' ? newMenuButtonBg : undefined,
      buttonTextColor: newMenuKind === 'button' ? newMenuButtonText : undefined,
      buttonVariant: newMenuKind === 'button' ? newMenuButtonVariant : undefined,
      enabled: true,
    };
    const nextSettings = {...settings, menu: [...settings.menu, nextItem]};
    setSettings(nextSettings);
    setNewMenuLabel('');
    setNewMenuExtUrl('https://');
    void handleSaveSettings(nextSettings);
  }

  async function handleSendTestEmail(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const res = await fetch('/api/admin/notifications/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({to: testEmailTo}),
    });
    const data = (await res.json()) as {log?: EmailDispatchLog; error?: string};
    if (!res.ok) {
      setErrorMsg(data.error || 'Could not send test email.');
      return;
    }
    await fetchAdminData(token);
    setFeedbackMsg(
      data.log?.status === 'sent'
        ? `Test email delivered to ${testEmailTo}.`
        : `Test email logged (${data.log?.detail})`,
    );
    setTestEmailTo('');
  }

  async function handleBroadcastAlerts(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const res = await fetch('/api/admin/notifications/broadcast', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        subject: broadcastSubject,
        message: broadcastMessage,
        productId: broadcastProductId,
      }),
    });
    const data = (await res.json()) as {sentCount?: number; error?: string};
    if (!res.ok) {
      setErrorMsg(data.error || 'Broadcast failed.');
      return;
    }
    await fetchAdminData(token);
    setFeedbackMsg(`Dispatched product notification to ${data.sentCount || 0} subscriber(s).`);
  }

  async function handleStartAdminTotpSetup() {
    setErrorMsg('');
    setSecurityBusy(true);
    try {
      const res = await fetch('/api/admin/totp/setup', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as TotpSetupPayload & {error?: string};
      if (!res.ok || !data.qrDataUrl) {
        setErrorMsg(data.error || 'Could not initiate Admin Authenticator setup.');
        return;
      }
      setAdminTotpSetup(data);
      setAdminTotpConfirmCode('');
    } finally {
      setSecurityBusy(false);
    }
  }

  async function handleConfirmAdminTotpSetup(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSecurityBusy(true);
    try {
      const res = await fetch('/api/admin/totp/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({code: adminTotpConfirmCode.trim()}),
      });
      const data = (await res.json()) as {totpEnabled?: boolean; error?: string};
      if (!res.ok || !data.totpEnabled) {
        setErrorMsg(data.error || 'Verification code did not match.');
        return;
      }
      setAdminTotpSetup(null);
      setAdminTotpConfirmCode('');
      await fetchAdminData(token);
      loadAdminAuthStatus();
      setFeedbackMsg('Admin Authenticator App 2FA is now active.');
    } finally {
      setSecurityBusy(false);
    }
  }

  async function handleDisableAdminTotp() {
    setErrorMsg('');
    setSecurityBusy(true);
    try {
      const res = await fetch('/api/admin/totp/disable', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      if (res.ok) {
        setAdminTotpSetup(null);
        await fetchAdminData(token);
        loadAdminAuthStatus();
        setFeedbackMsg('Admin Authenticator App 2FA has been disabled.');
      }
    } finally {
      setSecurityBusy(false);
    }
  }

  async function handleUpdateUserAccess(
    userId: string,
    patch: {disabled?: boolean; resetTotp?: boolean},
  ) {
    setErrorMsg('');
    setSecurityBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as {user?: CustomerProfile; error?: string};
      if (!res.ok || !data.user) {
        setErrorMsg(data.error || 'Could not update user account status.');
        return;
      }
      await fetchAdminData(token);
      setFeedbackMsg(
        patch.resetTotp
          ? `Reset Authenticator 2FA for ${data.user.email}.`
          : `${data.user.disabled ? 'Disabled' : 'Re-enabled'} login access for ${data.user.email}.`,
      );
    } finally {
      setSecurityBusy(false);
    }
  }

  async function handleSendOtpTemplateTest(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setErrorMsg('');
    setSecurityBusy(true);
    try {
      await handleSaveSettings({
        ...settings,
        auth: {
          ...settings.auth,
          allowedAdminEmails: allowedAdminEmailsText
            .split(/[,\n]+/)
            .map((v) => v.trim().toLowerCase())
            .filter(Boolean),
        },
      });
      const res = await fetch('/api/admin/otp-template/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({to: otpTestEmail.trim()}),
      });
      const data = (await res.json()) as {log?: EmailDispatchLog; error?: string};
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not dispatch test OTP email.');
        return;
      }
      await fetchAdminData(token);
      setFeedbackMsg(
        data.log?.status === 'sent'
          ? `Test OTP template email sent to ${otpTestEmail}.`
          : `Test OTP template logged (${data.log?.detail})`,
      );
    } finally {
      setSecurityBusy(false);
    }
  }

  async function handleDownloadZipBundle() {
    setDownloadingZip(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/download-bundle', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        setErrorMsg('Could not generate ZIP archive.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'advitya-sanatani-php-website-with-db.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setFeedbackMsg('Downloaded complete PHP website + MySQL database ZIP bundle.');
    } finally {
      setDownloadingZip(false);
    }
  }

  function downloadFile(filename: string, content: string) {
    const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function copyFileContent(filename: string, content: string) {
    await navigator.clipboard.writeText(content);
    setCopiedFile(filename);
    setTimeout(() => setCopiedFile(''), 1800);
  }

  if (!token) {
    const isBootstrap = authStatus && !authStatus.initialized;
    const isDemoMode = Boolean(authStatus?.demoActive || authStatus?.mode === 'demo');
    const requireEmailOnLogin = isBootstrap || isDemoMode || Boolean(authStatus?.hasEmail);
    const adminEnabledSsoMap: Partial<Record<OAuthProviderId, boolean>> =
      authStatus?.enabledProviders || {
        google: Boolean(authStatus?.googleEnabled),
        microsoft: Boolean(authStatus?.microsoftEnabled),
      };
    const anyAdminSsoEnabled = OAUTH_PROVIDER_META.some(
      (p) => adminEnabledSsoMap[p.id] === true,
    );
    const showAdminSso =
      !isBootstrap &&
      !isDemoMode &&
      authView === 'login' &&
      Boolean(authStatus?.allowAdminSso) &&
      anyAdminSsoEnabled;

    const activeAdminLoginTheme =
      loginPanels?.admin || settings?.loginPanels?.admin || DEFAULT_LOGIN_PANELS_CONFIG.admin;

    return (
      <LoginPanelThemedShell
        config={activeAdminLoginTheme}
        websiteName={websiteName || settings?.websiteName || 'Petals Crystal Store'}
      >
        <div className="w-full">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div className="w-11 h-11 rounded-lg bg-[#F3ECE1] border border-[#E4D9C8] flex items-center justify-center text-[#7A241D]">
              {authView === 'totp_challenge' ? (
                <ShieldCheck className="w-5 h-5" />
              ) : authView.startsWith('recovery_') ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <GoogleTranslateControl
                language={language || adminLang}
                onChangeLanguage={(lang) => {
                  setAdminLang(lang);
                  onChangeLanguage?.(lang);
                }}
                variant="header"
                className="text-[#1F1A16]"
              />
            </div>
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16] mb-2">
            {authView === 'force_setup'
              ? 'Create Permanent Admin Account'
              : authView === 'forgot'
                ? 'Forgot Admin Password'
                : authView === 'reset'
                  ? 'Reset Admin Password'
                  : authView === 'totp_challenge'
                    ? 'Admin Authenticator 2FA'
                    : authView === 'recovery_email'
                      ? 'Admin Lost-Mobile Recovery'
                      : authView === 'recovery_otp'
                        ? 'Verify Admin Email OTP'
                        : authView === 'recovery_new_totp'
                          ? 'Link New Admin Authenticator'
                          : isBootstrap
                            ? 'Claim Store Admin Access'
                            : 'Merchant Admin Sign In'}
          </h1>
          <p className="text-sm text-[#6B5E52] mb-6 leading-relaxed">
            {authView === 'force_setup'
              ? 'Required step: create your real Super Admin email and strong password (min 8 characters). As soon as you save, the temporary demo@demo.com account and password will be permanently deleted.'
              : authView === 'forgot'
                ? 'Enter your registered Admin Email ID to receive a 6-digit verification code via email.'
                : authView === 'reset'
                  ? 'Enter the 6-digit verification code sent to your email and choose a new admin password.'
                  : authView === 'totp_challenge'
                    ? 'Enter the current 6-digit code from your Admin Authenticator App.'
                    : authView === 'recovery_email'
                      ? 'Lost your mobile phone? Verify your Admin Email ID with an online OTP to remove the lost authenticator and link a new device.'
                      : authView === 'recovery_otp'
                        ? 'Enter the 6-digit online OTP sent to your Admin Email ID.'
                        : authView === 'recovery_new_totp'
                          ? 'Scan the new QR code in your Authenticator App and verify with a 6-digit code.'
                          : isBootstrap
                            ? 'First-run setup: register your Admin Email ID and password (minimum 8 characters) to unlock products, Homepage CMS banners, Indian gateways, Shiprocket, and PHP ZIP export.'
                            : isDemoMode
                              ? 'First-time login is active. Sign in with the temporary demo credentials below — you will be required to create your own permanent Admin account right after.'
                              : 'Sign in with Admin Email & Password, or an authorized SSO account.'}
          </p>

          {authView === 'login' && isDemoMode && (
            <div className="mb-5 rounded-lg border border-[#9A6F26]/35 bg-[#FAF4E8] px-4 py-3 text-xs text-[#4A3F35] space-y-1">
              <p className="font-semibold text-[#7A241D]">First-Time Demo Login Active</p>
              <p>
                Email: <code className="font-mono-tabular font-semibold bg-white px-1.5 py-0.5 rounded border border-[#E4D9C8]">demo@demo.com</code>
                {' · '}
                Password: <code className="font-mono-tabular font-semibold bg-white px-1.5 py-0.5 rounded border border-[#E4D9C8]">demo</code>
              </p>
              <p className="text-[11px] text-[#6B5E52]">
                This temporary account is permanently deleted the moment you create your new Admin account.
              </p>
            </div>
          )}

          {authNotice && (
            <p className="mb-4 text-xs text-[#2E6F40] font-medium bg-[#2E6F40]/10 px-3 py-2 rounded">
              {authNotice}
            </p>
          )}
          {authError && (
            <p className="mb-4 text-xs text-[#7A241D] font-medium bg-[#7A241D]/10 px-3 py-2 rounded">
              {authError}
            </p>
          )}

          {showAdminSso && (
            <SsoButtonsGrid
              enabledMap={adminEnabledSsoMap}
              busyProvider={adminOauthBusy}
              onSelectProvider={(prov) => void startAdminOAuthPopup(prov)}
              actionPrefix="Sign in with"
            />
          )}

          {authView === 'login' && (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  Admin Email ID {requireEmailOnLogin ? '*' : '(Optional)'}
                </label>
                <input
                  required={requireEmailOnLogin}
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@advityasanatani.in"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#4A3F35]">
                    {isBootstrap ? 'Create Admin Password *' : 'Admin Password *'}
                  </label>
                  {!isBootstrap && !isDemoMode && authStatus?.mode !== 'env' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthError('');
                        setAuthNotice('');
                        setAuthView('forgot');
                      }}
                      className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <input
                  required
                  type="password"
                  minLength={isBootstrap ? 8 : 1}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-[#4A3F35] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="mt-0.5 accent-[#7A241D]"
                />
                <span>
                  <strong>Remember me for 1 month</strong> (unchecked sessions remain logged in for 1 week via browser cookie)
                </span>
              </label>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 text-sm font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded-md transition-colors cursor-pointer"
              >
                {authLoading
                  ? 'Verifying...'
                  : isBootstrap
                    ? 'Save Credentials & Open Admin'
                    : 'Sign In to Admin Panel'}
              </button>

              {!isBootstrap && !isDemoMode && authStatus?.authenticatorEnabled !== false && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthNotice('');
                    setAuthView('recovery_email');
                  }}
                  className="w-full pt-1 text-left text-[11px] text-[#6B5E52] hover:text-[#7A241D] flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-[#9A6F26]" />
                  <span>Lost mobile / Authenticator unavailable? Verify via Admin Email OTP</span>
                </button>
              )}
              {!isBootstrap && !isDemoMode && authStatus?.mode !== 'env' && (
                <p className="pt-2 border-t border-[#E4D9C8]/70 text-[11px] text-[#6B5E52] leading-relaxed">
                  No email access? You can reset your Admin email or password from the server terminal with{' '}
                  <code className="font-mono-tabular bg-[#FAF7F2] px-1 py-0.5 rounded border border-[#E4D9C8]">
                    npm run admin:reset
                  </code>{' '}
                  (see README).
                </p>
              )}
            </form>
          )}

          {authView === 'force_setup' && (
            <form onSubmit={handleForceAdminSetup} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  Admin Display Name (Optional)
                </label>
                <input
                  type="text"
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  placeholder="Store Owner"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  New Permanent Admin Email ID *
                </label>
                <input
                  required
                  autoFocus
                  type="email"
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  placeholder="owner@yourdomain.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  New Admin Password (min 8 characters) *
                </label>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  Confirm New Password *
                </label>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={setupConfirmPassword}
                  onChange={(e) => setSetupConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-[#4A3F35] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="mt-0.5 accent-[#7A241D]"
                />
                <span>
                  <strong>Remember me for 1 month</strong>
                </span>
              </label>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#5E1A15] rounded-md transition-colors cursor-pointer"
              >
                {authLoading
                  ? 'Creating Admin & Deleting Demo...'
                  : 'Create Admin & Delete demo@demo.com'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSetupToken('');
                  setSetupPassword('');
                  setSetupConfirmPassword('');
                  setAuthError('');
                  setAuthNotice('');
                  setAuthView('login');
                }}
                className="w-full text-xs font-semibold text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
              >
                Cancel & Return to Sign In
              </button>
            </form>
          )}

          {authView === 'totp_challenge' && (
            <form onSubmit={handleAdminTotpChallenge} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  6-Digit Admin Authenticator Code *
                </label>
                <input
                  required
                  autoFocus
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={adminTotpCode}
                  onChange={(e) => setAdminTotpCode(e.target.value)}
                  placeholder="000000"
                  className="w-full px-3.5 py-2.5 text-center text-lg tracking-[0.25em] font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
              >
                {authLoading ? 'Verifying...' : 'Verify & Open Admin'}
              </button>
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthNotice('');
                    setAuthView('recovery_email');
                  }}
                  className="text-[#7A241D] font-semibold hover:underline cursor-pointer"
                >
                  Lost mobile? Recover via Email OTP
                </button>
                <button
                  type="button"
                  onClick={() => setAuthView('login')}
                  className="text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
                >
                  Back
                </button>
              </div>
            </form>
          )}

          {authView === 'recovery_email' && (
            <form onSubmit={handleAdminRecoverySendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  Authorized Admin Email ID *
                </label>
                <input
                  required
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@advityasanatani.in"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
              >
                {authLoading ? 'Sending OTP...' : 'Send Admin Recovery OTP'}
              </button>
              <button
                type="button"
                onClick={() => setAuthView('login')}
                className="w-full text-xs font-semibold text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
              >
                Back to Admin Sign In
              </button>
            </form>
          )}

          {authView === 'recovery_otp' && (
            <form onSubmit={handleAdminRecoveryVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  6-Digit Admin Email OTP *
                </label>
                <input
                  required
                  autoFocus
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={adminRecoveryOtp}
                  onChange={(e) => setAdminRecoveryOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 text-center text-lg tracking-[0.25em] font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
              >
                {authLoading ? 'Verifying OTP...' : 'Verify Email OTP & Generate New QR'}
              </button>
              <button
                type="button"
                onClick={() => setAuthView('login')}
                className="w-full text-xs font-semibold text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}

          {authView === 'recovery_new_totp' && adminRecoverySetup && (
            <div className="space-y-4">
              <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg flex flex-col items-center text-center space-y-2">
                <img
                  src={adminRecoverySetup.qrDataUrl}
                  alt="New Admin Authenticator QR"
                  className="w-44 h-44 rounded-lg border border-[#E4D9C8] bg-white p-2"
                />
                <p className="text-[11px] text-[#6B5E52]">
                  Manual key:{' '}
                  <code className="px-1.5 py-0.5 bg-white border border-[#E4D9C8] rounded font-mono-tabular font-semibold text-[#1F1A16]">
                    {adminRecoverySetup.secret}
                  </code>
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  Enter 6-Digit Code from New Authenticator *
                </label>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={adminRecoveryNewCode}
                  onChange={(e) => setAdminRecoveryNewCode(e.target.value)}
                  placeholder="000000"
                  className="w-full px-3.5 py-2.5 text-center text-lg tracking-[0.25em] font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleAdminRecoveryComplete(false)}
                className="w-full h-11 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
              >
                {authLoading ? 'Activating...' : 'Activate New Authenticator & Open Admin'}
              </button>
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleAdminRecoveryComplete(true)}
                className="w-full py-1.5 text-xs font-semibold text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
              >
                Open Admin without linking a new Authenticator right now
              </button>
            </div>
          )}

          {authView === 'forgot' && (
            <form onSubmit={handleAdminForgotPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  Registered Admin Email ID *
                </label>
                <input
                  required
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@advityasanatani.in"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#9A6F26]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md transition-colors cursor-pointer"
              >
                {authLoading ? 'Sending Code...' : 'Send 6-Digit Reset Code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAuthView('login');
                }}
                className="w-full text-xs font-semibold text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
              >
                Back to Admin Sign In
              </button>
            </form>
          )}

          {authView === 'reset' && (
            <form onSubmit={handleAdminResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  Admin Email ID *
                </label>
                <input
                  required
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  6-Digit Verification Code *
                </label>
                <input
                  required
                  type="text"
                  maxLength={6}
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                  New Password (min 6 characters) *
                </label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 text-sm font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded-md transition-colors cursor-pointer"
              >
                {authLoading ? 'Updating Password...' : 'Reset Password & Sign In'}
              </button>
              <button
                type="button"
                onClick={() => setAuthView('login')}
                className="w-full text-xs font-semibold text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      </LoginPanelThemedShell>
    );
  }

  const totalRevenue = orders.reduce((acc, o) => acc + o.totalAmount, 0);
  const publishedCount = products.filter((p) => p.status === 'published').length;
  const activePhpDoc = phpFiles.find((f) => f.filename === selectedPhpFile) || phpFiles[0];
  const formDiscount = getDiscountPercent(Number(form.regularPrice), Number(form.salePrice));

  const adminNavItems = (
    [
      {id: 'overview', label: 'Overview', icon: LayoutDashboard},
      {id: 'products', label: `All Products (${products.length})`, icon: Package},
      {id: 'editor', label: form.id ? 'Edit Product' : 'Add New Product', icon: Plus},
      {
        id: 'categories',
        label: `Categories (${settings?.homepage.categories.length || 0})`,
        icon: FolderTree,
      },
      {id: 'menu', label: 'Menu Builder', icon: ListTree},
      {id: 'front_page_theme', label: 'Front Page Theme (500)', icon: LayoutGrid},
      {id: 'category_page_studio', label: 'Category Page (200)', icon: SlidersHorizontal},
      {id: 'homepage', label: 'Home Page Edit', icon: LayoutTemplate},
      {id: 'colors', label: 'Color & Size Studio', icon: Palette},
      {id: 'footer_studio', label: 'Footer (100 Styles & Builder)', icon: LayoutTemplate},
      {id: 'media', label: 'Media Library', icon: ImageIcon},
      {id: 'size_charts', label: 'Size Charts', icon: Ruler},
      {id: 'spec_templates', label: 'Spec & Tab Templates', icon: ListTree},
      {
        id: 'shortcodes',
        label: `Shortcodes (${settings?.customShortcodes?.length || 0})`,
        icon: Code2,
      },
      {id: 'orders', label: `Orders & Bookings (${orders.length})`, icon: ShoppingCart},
      {id: 'reviews', label: `Review & Question (${reviews.length} / ${questions.length})`, icon: Star},
      {id: 'coupons', label: `Coupons (${coupons.length})`, icon: Tag},
      {id: 'shipping_tax', label: 'Shipping & Tax Rules', icon: Calculator},
      {id: 'payments', label: 'Payment Name', icon: CreditCard},
      {id: 'invoice', label: 'Invoice PDF Setup', icon: Receipt},
      {id: 'cms', label: `CMS Posts/Pages (${cmsPages.length})`, icon: BookOpen},
      {id: 'seo', label: 'SEO & Search Engines', icon: Globe},
      {id: 'login_studio', label: 'Login Panel Studio (100)', icon: Lock},
      {id: 'cart_studio', label: 'Cart Page & Themes (100)', icon: ShoppingBag},
      {id: 'checkout_studio', label: 'Checkout & Address Fields (100)', icon: CreditCard},
      {id: 'analytics', label: 'Analytics & Feeds', icon: BarChart3},
      {id: 'multi_seller', label: 'Multi-Seller & Commission', icon: Store},
      {id: 'notifications', label: `Email & Alerts (${subscribers.length})`, icon: Bell},
      {
        id: 'sms',
        label: `SMS Providers (${settings?.sms?.enabled ? 'ON' : 'OFF'})`,
        icon: Smartphone,
      },
      {id: 'promo_campaigns', label: 'Offers & Campaigns', icon: Gift},
      {id: 'security', label: 'Roles, Users & 2FA', icon: Shield},
      {id: 'webhooks_cli', label: 'HPOS, Webhooks & CLI', icon: Webhook},
      {id: 'php', label: 'PHP + DB Download', icon: Code2},
    ] as const
  ).filter((item) => canAccessTab(adminRole, item.id));

  const activeNavItem =
    adminNavItems.find((item) => item.id === activeTab) || adminNavItems[0];

  const handleSelectNavTab = (tabId: AdminTab) => {
    if (tabId === 'editor' && activeTab !== 'editor') {
      startNewProduct();
    } else {
      setActiveTab(tabId);
    }
    setMobileSidebarOpen(false);
  };

  const handleLockAdminConsole = () => {
    void fetch('/api/admin/logout', {method: 'POST', credentials: 'include'}).catch(() => {});
    setMobileSidebarOpen(false);
    setToken('');
  };

  const renderSidebarBody = (isMobileDrawer: boolean) => (
    <>
      <div>
        <div className="px-5 py-5 border-b border-white/10 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#B58938] font-semibold truncate">
                {settings?.websiteName || 'Store Manager'}
              </p>
              <p className="font-display text-xl font-semibold text-white mt-0.5">
                Admin Console
              </p>
            </div>
            {isMobileDrawer && (
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Close admin sidebar"
                className="p-1.5 rounded-md bg-white/10 text-[#FAF7F2] hover:bg-white/20 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-block text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-[#F3ECE1]">
              Role: {adminRole.replace('_', ' ')}
            </span>
            <button
              type="button"
              onClick={() => setAdminBarLocked((prev) => !prev)}
              title={adminBarLocked ? 'Admin Bar is locked in place (sticky)' : 'Lock Admin Bar in place'}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${
                adminBarLocked
                  ? 'bg-[#B58938]/20 border-[#B58938]/60 text-[#F4D078]'
                  : 'bg-white/5 border-white/15 text-[#D6CBB8] hover:text-white'
              }`}
            >
              {adminBarLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              <span>{adminBarLocked ? 'Bar Locked' : 'Lock Bar'}</span>
            </button>
          </div>
          <GoogleTranslateControl
            language={language || adminLang}
            onChangeLanguage={(lang) => {
              setAdminLang(lang);
              onChangeLanguage?.(lang);
            }}
            variant="admin"
            className="pt-1"
          />
        </div>

        <nav className="p-3 space-y-1" aria-label="Admin Navigation">
          {adminNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNavTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#7A241D] text-white'
                    : 'text-[#D6CBB8] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={() => setAdminBarLocked((prev) => !prev)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#F4D078] hover:text-white border border-[#B58938]/40 rounded-md cursor-pointer"
        >
          {adminBarLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          <span>{adminBarLocked ? 'Admin Bar Locked (Tap to Unlock)' : 'Lock Admin Bar'}</span>
        </button>
        <button
          type="button"
          onClick={handleLockAdminConsole}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#D6CBB8] hover:text-white border border-white/15 rounded-md cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Lock Admin Panel</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-[calc(100vh-110px)] w-full flex flex-col lg:flex-row bg-[#FAF7F2]">
      {/* Mobile Compact Admin Top Bar (Sticky when Admin Bar is Locked) */}
      <div
        className={`lg:hidden bg-[#1F1A16] text-[#FAF7F2] px-3 py-2.5 border-b border-white/10 shadow-md flex items-center justify-between gap-2 ${
          adminBarLocked ? 'sticky top-0 z-30' : ''
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open admin sidebar menu"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#7A241D] text-white text-xs font-semibold shrink-0 cursor-pointer hover:bg-[#5E1A15]"
          >
            <Menu className="w-4 h-4" />
            <span>Menu</span>
          </button>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.12em] text-[#B58938] font-semibold truncate">
              Admin Console
            </p>
            <p className="text-xs font-semibold text-white truncate">
              {activeNavItem?.label || 'Overview'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setAdminBarLocked((prev) => !prev)}
            aria-pressed={adminBarLocked}
            title={adminBarLocked ? 'Unlock Admin Bar' : 'Lock Admin Bar'}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
              adminBarLocked
                ? 'bg-[#B58938]/25 border-[#B58938] text-[#F4D078]'
                : 'bg-white/10 border-white/20 text-[#E6DDD0]'
            }`}
          >
            {adminBarLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            <span>{adminBarLocked ? 'Bar Locked' : 'Lock Bar'}</span>
          </button>
          <button
            type="button"
            onClick={handleLockAdminConsole}
            title="Lock Admin Panel (Sign Out)"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium border border-white/20 text-[#E6DDD0] hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mobile Slide-Out Sidebar Drawer */}
      {mobileSidebarOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9995] lg:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Admin Sidebar"
          >
            <button
              type="button"
              aria-label="Close sidebar overlay"
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-[1px] cursor-pointer"
            />
            <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[#1F1A16] text-[#FAF7F2] flex flex-col justify-between overflow-y-auto shadow-2xl">
              {renderSidebarBody(true)}
            </aside>
          </div>,
          document.body,
        )}

      {/* Desktop Full-Height Store Admin Sidebar */}
      <aside
        className={`hidden lg:flex lg:w-68 bg-[#1F1A16] text-[#FAF7F2] shrink-0 flex-col justify-between ${
          adminBarLocked ? 'lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto' : ''
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Main Full-Screen Workspace */}
      <div className="flex-1 w-full max-w-none py-4 px-3.5 sm:px-5 md:px-6 min-[1501px]:max-w-[1920px] min-[1501px]:px-8">
        {/* Top Admin Quick Search & Jump Bar */}
        <div className="sticky top-0 z-20 -mx-3.5 sm:-mx-5 md:-mx-6 min-[1501px]:-mx-8 px-3.5 sm:px-5 md:px-6 min-[1501px]:px-8 py-2.5 mb-5 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E4D9C8] flex flex-wrap items-center justify-between gap-3">
          <AdminQuickSearch
            allowedTabIds={new Set(adminNavItems.map((i) => i.id))}
            onSelectEntry={(entry: AdminSearchEntry) => {
              const target = entry.tabId as AdminTab;
              if (target === 'editor' && activeTab !== 'editor') {
                startNewProduct();
              } else {
                setActiveTab(target);
              }
              if (entry.colorSectionId) {
                setFocusColorSectionId(entry.colorSectionId);
              } else {
                window.scrollTo({top: 0, behavior: 'smooth'});
              }
            }}
          />
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-block text-[11px] font-semibold text-[#6B5E52] px-2.5 py-1 rounded-md bg-white border border-[#E4D9C8]">
              {activeNavItem?.label || 'Overview'}
            </span>
            <button
              type="button"
              disabled={clearingCache}
              onClick={() => void handleClearCache()}
              title="Clear server image cache, bump storefront cache version, and refresh live data"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#F5EFE6] text-[#5B4031] border border-[#D9CBB6] text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${clearingCache ? 'animate-spin' : ''}`} />
              <span>{clearingCache ? 'Clearing…' : 'Clear Cache'}</span>
            </button>
            {activeTab === 'editor' && (
              <button
                type="submit"
                form="admin-product-editor-form"
                disabled={savingProduct}
                className="px-4 py-1.5 rounded-lg bg-[#7A241D] hover:bg-[#5E1A15] text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {savingProduct ? 'Saving…' : 'Update Product'}
              </button>
            )}
            {settings &&
              activeTab !== 'overview' &&
              activeTab !== 'products' &&
              activeTab !== 'editor' &&
              activeTab !== 'orders' &&
              activeTab !== 'reviews' &&
              activeTab !== 'coupons' &&
              activeTab !== 'media' &&
              activeTab !== 'php' && (
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => void handleSaveSettings(settings)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#7A241D] hover:bg-[#5E1A15] text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {savingSettings ? 'Saving…' : 'Save Changes'}
                </button>
              )}
          </div>
        </div>

        {(feedbackMsg || errorMsg) &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="fixed bottom-5 right-5 z-[9990] flex flex-col gap-2 max-w-md w-[calc(100vw-2.5rem)] pointer-events-none"
              aria-live="polite"
            >
              {feedbackMsg && (
                <div className="pointer-events-auto px-4 py-3 bg-[#1F4E2C] text-white border border-[#2E6F40] rounded-lg shadow-xl text-xs sm:text-sm font-medium flex items-start justify-between gap-3">
                  <span>{feedbackMsg}</span>
                  <button
                    type="button"
                    onClick={() => setFeedbackMsg('')}
                    aria-label="Dismiss notification"
                    className="p-0.5 rounded hover:bg-white/15 shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              {errorMsg && (
                <div className="pointer-events-auto px-4 py-3 bg-[#7A241D] text-white border border-[#5B1914] rounded-lg shadow-xl text-xs sm:text-sm font-medium flex items-start justify-between gap-3">
                  <span>{errorMsg}</span>
                  <button
                    type="button"
                    onClick={() => setErrorMsg('')}
                    aria-label="Dismiss error"
                    className="p-0.5 rounded hover:bg-white/15 shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>,
            document.body,
          )}

        {/* TAB 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                  Catalog &amp; Store Overview
                </h1>
                <p className="text-sm text-[#6B5E52]">
                  Manage products, Indian gateways, INR/USD/EUR/GBP rates, Shiprocket, and PHP ZIP
                  downloads.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadZipBundle}
                  disabled={downloadingZip}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1F1A16] bg-[#F3ECE1] border border-[#CDBEAA] hover:border-[#9A6F26] rounded-md cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>{downloadingZip ? 'Packaging ZIP...' : 'Download PHP + DB ZIP'}</span>
                </button>
                <button
                  type="button"
                  onClick={startNewProduct}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Product</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white border border-[#E4D9C8] rounded-lg p-5">
                <p className="text-xs text-[#6B5E52] mb-1">Published Offerings</p>
                <p className="text-2xl font-bold text-[#1F1A16] tabular-nums">
                  {publishedCount} / {products.length}
                </p>
              </div>
              <div className="bg-white border border-[#E4D9C8] rounded-lg p-5">
                <p className="text-xs text-[#6B5E52] mb-1">Customer Orders</p>
                <p className="text-2xl font-bold text-[#1F1A16] tabular-nums">{orders.length}</p>
              </div>
              <div className="bg-white border border-[#E4D9C8] rounded-lg p-5">
                <p className="text-xs text-[#6B5E52] mb-1">Total Sales (INR Base)</p>
                <p className="text-2xl font-bold text-[#1F1A16] tabular-nums">
                  {formatINR(totalRevenue)}
                </p>
              </div>
              <div className="bg-white border border-[#E4D9C8] rounded-lg p-5">
                <p className="text-xs text-[#6B5E52] mb-1">Alert Subscribers</p>
                <p className="text-2xl font-bold text-[#1F1A16] tabular-nums">
                  {subscribers.length}
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E4D9C8] flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                  Quick Catalog Preview
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
                >
                  Manage All Products
                </button>
              </div>
              <div className="divide-y divide-[#F3ECE1]">
                {products.slice(0, 5).map((p) => (
                  <div key={p.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded bg-[#F3ECE1] overflow-hidden shrink-0">
                        <ResilientImage
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1F1A16] truncate">{p.name}</p>
                        <p className="text-xs text-[#6B5E52]">
                          {p.category} · SKU {p.sku} · Stock {p.stock}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-sm font-bold text-[#1F1A16] tabular-nums">
                        {formatINR(p.salePrice)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditProduct(p)}
                        className="text-xs font-semibold text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Products Table + Bulk Actions + CSV Import/Export */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                  Products &amp; Bulk Inventory
                </h1>
                <p className="text-sm text-[#6B5E52]">
                  Manage simple, variable, grouped, external, virtual &amp; digital products, run bulk edits, or import/export CSV.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void downloadAuthenticatedBlob(
                      '/api/admin/products/export.csv',
                      token,
                      'products-catalog.csv',
                      setErrorMsg,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1A16] bg-white border border-[#CDBEAA] hover:border-[#9A6F26] rounded-md cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#2E6F40]" />
                  <span>Export CSV</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1A16] bg-[#F3ECE1] border border-[#CDBEAA] hover:border-[#9A6F26] rounded-md cursor-pointer">
                  <UploadCloud className="w-4 h-4 text-[#7A241D]" />
                  <span>Import CSV</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleImportProductsCsv}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={startNewProduct}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            {selectedProductIds.length > 0 && (
              <div className="bg-white border-2 border-[#7A241D]/30 rounded-xl p-4 flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-[#1F1A16]">
                  {selectedProductIds.length} selected:
                </span>
                <select
                  value={bulkAction}
                  onChange={(e) =>
                    setBulkAction(
                      e.target.value as
                        | 'publish'
                        | 'draft'
                        | 'delete'
                        | 'price_percent'
                        | 'set_stock'
                        | 'set_category',
                    )
                  }
                  className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  <option value="publish">Publish Selected</option>
                  <option value="draft">Move to Draft</option>
                  <option value="price_percent">Adjust Sale Price by % (e.g. -10 or 15)</option>
                  <option value="set_stock">Set Stock Quantity</option>
                  <option value="set_category">Change Category Name</option>
                  <option value="delete">Delete Selected</option>
                </select>
                {(bulkAction === 'price_percent' ||
                  bulkAction === 'set_stock' ||
                  bulkAction === 'set_category') && (
                  <input
                    type="text"
                    value={bulkValue}
                    onChange={(e) => setBulkValue(e.target.value)}
                    placeholder={
                      bulkAction === 'price_percent'
                        ? '-10 or +15'
                        : bulkAction === 'set_stock'
                          ? '25'
                          : 'Rudraksha'
                    }
                    className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                )}
                <button
                  type="button"
                  disabled={runningBulk}
                  onClick={() => void handleBulkProductAction()}
                  className="px-4 py-1.5 font-semibold text-white bg-[#1F1A16] rounded cursor-pointer"
                >
                  {runningBulk ? 'Applying...' : 'Apply Bulk Action'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedProductIds([])}
                  className="text-[#6B5E52] underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}

            {(() => {
              const nameCounts = new Map<string, number>();
              const slugCounts = new Map<string, number>();
              for (const p of products) {
                const nn = p.name.trim().toLowerCase();
                if (nn) nameCounts.set(nn, (nameCounts.get(nn) ?? 0) + 1);
                const ns = String(p.slug || '').trim().toLowerCase();
                if (ns) slugCounts.set(ns, (slugCounts.get(ns) ?? 0) + 1);
              }
              const duplicateNameRows = products.filter(
                (p) => (nameCounts.get(p.name.trim().toLowerCase()) ?? 0) > 1,
              ).length;
              const duplicateSlugRows = products.filter(
                (p) => (slugCounts.get(String(p.slug || '').trim().toLowerCase()) ?? 0) > 1,
              ).length;

              return (
                <>
                  {(duplicateNameRows > 0 || duplicateSlugRows > 0) && (
                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">
                          {duplicateNameRows > 0
                            ? `${duplicateNameRows} products share a duplicate Product Name`
                            : 'Duplicate product slugs detected'}
                          {duplicateSlugRows > 0 ? ` · ${duplicateSlugRows} duplicate slugs` : ''}
                        </p>
                        <p className="text-amber-800 mt-0.5">
                          Publishing remains enabled — duplicate names and their auto-numbered URL slugs (-1, -2, -3) are highlighted below for visibility.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E4D9C8] bg-[#FAF7F2] text-xs font-semibold text-[#6B5E52]">
                          <th className="py-3 px-4 w-8">
                            <input
                              type="checkbox"
                              checked={
                                products.length > 0 && selectedProductIds.length === products.length
                              }
                              onChange={(e) =>
                                setSelectedProductIds(
                                  e.target.checked ? products.map((p) => p.id) : [],
                                )
                              }
                              className="accent-[#7A241D]"
                            />
                          </th>
                          <th className="py-3 px-4">Product</th>
                          <th className="py-3 px-4">SKU &amp; Type</th>
                          <th className="py-3 px-4">Stock</th>
                          <th className="py-3 px-4">Price (INR)</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3ECE1] text-sm">
                        {products.map((product) => {
                          const isLow =
                            product.stock > (product.outOfStockThreshold ?? 0) &&
                            product.stock <= (product.lowStockThreshold ?? 5);
                          const nameCount =
                            nameCounts.get(product.name.trim().toLowerCase()) ?? 1;
                          const slugCount =
                            slugCounts.get(String(product.slug || '').trim().toLowerCase()) ?? 1;
                          const isDupName = nameCount > 1;
                          const isDupSlug = slugCount > 1;
                          const isAutoNumberedDupSlug =
                            isDupName && /-\d+$/.test(String(product.slug || ''));
                          const highlightRow = isDupName || isDupSlug;
                          return (
                            <tr
                              key={product.id}
                              className={
                                highlightRow
                                  ? 'bg-amber-50/55 hover:bg-amber-50/90 border-l-4 border-l-amber-500'
                                  : 'hover:bg-[#FAF7F2]/60'
                              }
                            >
                              <td className="py-3.5 px-4">
                                <input
                                  type="checkbox"
                                  checked={selectedProductIds.includes(product.id)}
                                  onChange={(e) =>
                                    setSelectedProductIds((prev) =>
                                      e.target.checked
                                        ? [...prev, product.id]
                                        : prev.filter((id) => id !== product.id),
                                    )
                                  }
                                  className="accent-[#7A241D]"
                                />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-11 h-11 rounded bg-[#F3ECE1] overflow-hidden shrink-0 border border-[#E4D9C8]">
                                    <ResilientImage
                                      src={product.imageUrl}
                                      alt={product.name}
                                      className="w-full h-full object-contain"
                                    />
                                  </div>
                                  <div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => startEditProduct(product)}
                                        className={`font-semibold hover:text-[#7A241D] text-left cursor-pointer ${
                                          isDupName
                                            ? 'text-amber-950 underline decoration-amber-400 decoration-wavy underline-offset-2'
                                            : 'text-[#1F1A16]'
                                        }`}
                                      >
                                        {product.name}
                                      </button>
                                      {isDupName && (
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-100 text-amber-900 border border-amber-300">
                                          <AlertTriangle className="w-2.5 h-2.5 text-amber-700" />
                                          Duplicate Name ({nameCount})
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5E52] mt-0.5">
                                      <span
                                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono-tabular text-[10px] border ${
                                          isDupSlug || isAutoNumberedDupSlug || isDupName
                                            ? 'bg-amber-100/90 text-amber-950 border-amber-300 font-semibold'
                                            : 'bg-[#FAF7F2] text-[#6B5E52] border-[#E4D9C8]'
                                        }`}
                                        title={`Saved URL slug: ${product.slug}`}
                                      >
                                        /product/{product.slug}
                                        {isDupSlug && ' (Duplicate Slug)'}
                                        {!isDupSlug && isAutoNumberedDupSlug && ' (Auto-numbered)'}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => onViewProduct(product.slug)}
                                        className="hover:underline cursor-pointer"
                                      >
                                        View on storefront
                                      </button>
                                      {product.featured && (
                                        <span className="text-[10px] font-semibold text-[#9A6F26]">
                                          · Featured
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                        <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#6B5E52]">
                          {product.sku}
                          <span className="block text-[10px] uppercase text-[#8C7E70]">
                            {product.productType || 'simple'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-xs">
                          <span
                            className={
                              product.stock <= (product.outOfStockThreshold ?? 0)
                                ? 'text-[#7A241D] font-semibold'
                                : isLow
                                  ? 'text-[#9A6F26] font-semibold'
                                  : 'text-[#2E6F40] font-medium'
                            }
                          >
                            {product.stock <= (product.outOfStockThreshold ?? 0)
                              ? product.backorderMode === 'allow'
                                ? 'Backorder'
                                : 'Out of stock'
                              : isLow
                                ? `Low stock (${product.stock})`
                                : `In stock (${product.stock})`}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          <span className="font-semibold text-[#1F1A16]">
                            {formatINR(product.salePrice)}
                          </span>
                          {product.regularPrice > product.salePrice && (
                            <span className="block text-xs text-[#8C7E70] line-through">
                              {formatINR(product.regularPrice)}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#4A3F35]">{product.category}</td>
                        <td className="py-3.5 px-4 text-xs capitalize text-[#4A3F35]">
                          {product.status}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleDuplicateProduct(product)}
                              title={`Duplicate ${product.name}`}
                              aria-label={`Duplicate ${product.name}`}
                              className="p-1.5 text-[#6B5E52] hover:text-[#7A241D] border border-[#E4D9C8] rounded cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditProduct(product)}
                              aria-label={`Edit ${product.name}`}
                              className="p-1.5 text-[#6B5E52] hover:text-[#1F1A16] border border-[#E4D9C8] rounded cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(product)}
                              aria-label={`Delete ${product.name}`}
                              className="p-1.5 text-[#6B5E52] hover:text-[#7A241D] border border-[#E4D9C8] rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
                </>
              );
            })()}
          </div>
        )}

        {/* TAB 3: Add / Edit Product Metaboxes */}
        {activeTab === 'editor' && (
          <form id="admin-product-editor-form" onSubmit={handleSaveProduct} className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                  {form.id ? 'Edit Product' : 'Add New Product'}
                </h1>
                <p className="text-sm text-[#6B5E52]">
                  Configure product type, variation galleries, granular stock/backorders, 6-mode tax, upsells, and SEO.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="px-4 py-2 text-xs font-semibold text-[#4A3F35] border border-[#CDBEAA] hover:border-[#7A241D] rounded-md cursor-pointer"
                >
                  ← All Products
                </button>
              </div>
            </div>

            {(editorDuplicateNameMatches.length > 0 ||
              editorDuplicateSlugMatches.length > 0 ||
              editorWillAutoNumberSlug ||
              editorHasAutoNumberedNameSlug) && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {editorDuplicateNameMatches.length > 0
                      ? `Duplicate Product Name (${editorDuplicateNameMatches.length} existing item${editorDuplicateNameMatches.length > 1 ? 's' : ''} with this title)`
                      : 'Duplicate URL Slug Detected'}
                  </p>
                  <p className="text-amber-800 mt-0.5">
                    Publishing is NOT blocked. Your product will be saved in the database with unique URL slug{' '}
                    <span className="font-mono-tabular font-semibold bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300">
                      /product/{editorPredictedSavedSlug || form.slug || 'product'}
                    </span>
                    .
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-6">
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-3">
                    Product Title, Type &amp; Sacred Copy
                  </h2>

                  <div className="space-y-4">
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="block text-xs font-semibold text-[#4A3F35]">
                          Product Name *
                        </label>
                        {editorDuplicateNameMatches.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-100 text-amber-900 border border-amber-300">
                            <AlertTriangle className="w-2.5 h-2.5 text-amber-700" />
                            Duplicate ({editorDuplicateNameMatches.length})
                          </span>
                        )}
                      </div>
                      <input
                        required
                        type="text"
                        value={form.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setForm((prev) => ({
                            ...prev,
                            name: val,
                            slug:
                              !prev.id && !slugManuallyEdited
                                ? resolveNextUniqueProductSlug(val, '')
                                : prev.slug,
                          }));
                        }}
                        placeholder="e.g., 1 Mukhi Savar Rudraksha"
                        className={`w-full px-3 py-2 text-sm rounded-md focus:outline-none ${
                          editorDuplicateNameMatches.length > 0
                            ? 'border-2 border-amber-500 bg-amber-50/75 text-amber-950 focus:bg-amber-50 focus:border-amber-600'
                            : 'border border-[#E4D9C8] bg-[#FAF7F2] focus:bg-white focus:border-[#9A6F26]'
                        }`}
                      />
                      {editorDuplicateNameMatches.length > 0 && (
                        <p className="text-[10px] text-amber-800 font-medium mt-1">
                          Already used by {editorDuplicateNameMatches.length} catalog product(s) — publish still allowed.
                        </p>
                      )}
                    </div>
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="block text-xs font-semibold text-[#4A3F35]">
                          URL Slug / Custom Permalink
                        </label>
                        {(editorDuplicateSlugMatches.length > 0 ||
                          editorWillAutoNumberSlug ||
                          editorHasAutoNumberedNameSlug) && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-100 text-amber-900 border border-amber-300">
                            {editorDuplicateSlugMatches.length > 0
                              ? 'Duplicate Slug'
                              : 'Auto -1/-2/-3'}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={formatUnifiedSlugPermalink(form.slug, form.customPermalink)}
                        onChange={(e) => {
                          const rawVal = e.target.value;
                          const hasManual = Boolean(rawVal.trim());
                          const parsed = parseUnifiedSlugPermalink(rawVal, '');
                          setSlugManuallyEdited(hasManual);
                          setForm((prev) => ({
                            ...prev,
                            slug: hasManual ? parsed.slug : '',
                            customPermalink: hasManual ? parsed.customPermalink : '',
                          }));
                        }}
                        placeholder="Auto-generated from Product Name (e.g. product-name-1)"
                        className={`w-full px-3 py-2 text-xs font-mono-tabular rounded-md focus:outline-none ${
                          editorDuplicateSlugMatches.length > 0 ||
                          editorWillAutoNumberSlug ||
                          editorHasAutoNumberedNameSlug
                            ? 'border-2 border-amber-500 bg-amber-50/75 text-amber-950 font-semibold focus:bg-amber-50 focus:border-amber-600'
                            : 'border border-[#E4D9C8] bg-[#FAF7F2] focus:bg-white focus:border-[#9A6F26]'
                        }`}
                      />
                      <p
                        className={`text-[11px] mt-1 font-mono-tabular break-all ${
                          editorDuplicateSlugMatches.length > 0 ||
                          editorWillAutoNumberSlug ||
                          editorHasAutoNumberedNameSlug
                            ? 'text-amber-900 font-semibold'
                            : 'text-[#6B5E52]'
                        }`}
                      >
                        {editorDuplicateSlugMatches.length > 0
                          ? `Will auto-save as: /product/${editorPredictedSavedSlug}`
                          : form.customPermalink?.trim()
                            ? `Live & Sitemap URL: ${
                                form.customPermalink.startsWith('/')
                                  ? form.customPermalink
                                  : `/${form.customPermalink}`
                              }`
                            : `Live & Sitemap URL: /product/${
                                editorPredictedSavedSlug || form.slug || slugify(form.name) || 'product'
                              }`}
                      </p>
                    </div>
                    <div className="w-full">
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        Product Type
                      </label>
                      <select
                        value={form.productType}
                        onChange={(e) =>
                          setForm((prev) => ({...prev, productType: e.target.value as ProductType}))
                        }
                        className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                      >
                        <option value="simple">Simple Product</option>
                        <option value="variable">Variable (with Variations)</option>
                        <option value="grouped">Grouped Product Bundle</option>
                        <option value="external">External / Affiliate</option>
                        <option value="virtual">Virtual Service (Puja / Consult)</option>
                        <option value="downloadable">Downloadable Digital File</option>
                      </select>
                    </div>
                  </div>

                  {form.productType === 'external' && (
                    <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block font-semibold mb-1">External / Affiliate URL *</label>
                        <input
                          type="url"
                          value={form.externalUrl}
                          onChange={(e) =>
                            setForm((prev) => ({...prev, externalUrl: e.target.value}))
                          }
                          placeholder="https://..."
                          className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">External Button Text</label>
                        <input
                          type="text"
                          value={form.externalButtonText}
                          onChange={(e) =>
                            setForm((prev) => ({...prev, externalButtonText: e.target.value}))
                          }
                          placeholder="Buy on Partner Store"
                          className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {form.productType === 'downloadable' && (
                    <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                      <div className="sm:col-span-2">
                        <label className="block font-semibold mb-1">Digital File URL (PDF/ZIP/Audio)</label>
                        <input
                          type="text"
                          value={form.digitalFileUrl}
                          onChange={(e) =>
                            setForm((prev) => ({...prev, digitalFileUrl: e.target.value}))
                          }
                          placeholder="https://... or /uploads/guide.pdf"
                          className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Download Limit</label>
                        <input
                          type="number"
                          min={0}
                          value={form.downloadLimit}
                          onChange={(e) =>
                            setForm((prev) => ({...prev, downloadLimit: e.target.value}))
                          }
                          className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Link Expiry (Days)</label>
                        <input
                          type="number"
                          min={1}
                          value={form.downloadExpiryDays}
                          onChange={(e) =>
                            setForm((prev) => ({...prev, downloadExpiryDays: e.target.value}))
                          }
                          className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {form.productType === 'grouped' && (
                    <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] text-xs space-y-2">
                      <p className="font-semibold text-[#4A3F35]">
                        Select Child Products Included in Grouped Bundle:
                      </p>
                      <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
                        {products
                          .filter((p) => p.id !== form.id)
                          .map((p) => (
                            <label
                              key={p.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E4D9C8] rounded cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={form.groupedProductIds.includes(p.id)}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    groupedProductIds: e.target.checked
                                      ? [...prev.groupedProductIds, p.id]
                                      : prev.groupedProductIds.filter((id) => id !== p.id),
                                  }))
                                }
                                className="accent-[#7A241D]"
                              />
                              <span>{p.name}</span>
                            </label>
                          ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Short Description
                    </label>
                    <AutoExpandTextarea
                      minRows={2}
                      value={form.shortDescription}
                      onChange={(e) =>
                        setForm((prev) => ({...prev, shortDescription: e.target.value}))
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Full Product Description
                    </label>
                    <AutoExpandTextarea
                      minRows={4}
                      value={form.description}
                      onChange={(e) => setForm((prev) => ({...prev, description: e.target.value}))}
                      className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Wearing Vidhi / Ritual Care Instructions
                    </label>
                    <AutoExpandTextarea
                      minRows={2}
                      value={form.ritualNote}
                      onChange={(e) => setForm((prev) => ({...prev, ritualNote: e.target.value}))}
                      className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>
                </div>

                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-3">
                    Pricing, Granular Inventory, Shipping &amp; 6-Mode Tax
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        Regular Price (₹) *
                      </label>
                      <input
                        required
                        type="number"
                        min={1}
                        value={form.regularPrice}
                        onChange={(e) =>
                          setForm((prev) => ({...prev, regularPrice: e.target.value}))
                        }
                        className="w-full px-3 py-2 text-sm tabular-nums border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        Sale Price (₹) *
                      </label>
                      <input
                        required
                        type="number"
                        min={1}
                        value={form.salePrice}
                        onChange={(e) => setForm((prev) => ({...prev, salePrice: e.target.value}))}
                        className="w-full px-3 py-2 text-sm tabular-nums border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                      />
                      {formDiscount > 0 && (
                        <p className="text-[11px] text-[#7A241D] font-medium mt-1">
                          Displays {formDiscount}% discount
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        Stock Quantity *
                      </label>
                      <input
                        required
                        type="number"
                        min={0}
                        value={form.stock}
                        onChange={(e) => setForm((prev) => ({...prev, stock: e.target.value}))}
                        className="w-full px-3 py-2 text-sm tabular-nums border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        Weight ({settings?.currency.weightUnit || 'kg'})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0.01}
                        value={form.weightKg}
                        onChange={(e) => setForm((prev) => ({...prev, weightKg: e.target.value}))}
                        className="w-full px-3 py-2 text-sm tabular-nums border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-[#4A3F35] mb-1">
                        Low-Stock Alert Threshold
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.lowStockThreshold}
                        onChange={(e) =>
                          setForm((prev) => ({...prev, lowStockThreshold: e.target.value}))
                        }
                        className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#4A3F35] mb-1">
                        Out-of-Stock Threshold
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.outOfStockThreshold}
                        onChange={(e) =>
                          setForm((prev) => ({...prev, outOfStockThreshold: e.target.value}))
                        }
                        className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#4A3F35] mb-1">
                        Backorder Policy
                      </label>
                      <select
                        value={form.backorderMode}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            backorderMode: e.target.value as BackorderMode,
                          }))
                        }
                        className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      >
                        <option value="deny">Block Backorders (Strict Stock)</option>
                        <option value="notify">Allow &amp; Notify Customer</option>
                        <option value="allow">Allow Backorders Freely</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-[#4A3F35] mb-1">
                        Shipping Class
                      </label>
                      <select
                        value={form.shippingClass}
                        onChange={(e) =>
                          setForm((prev) => ({...prev, shippingClass: e.target.value}))
                        }
                        className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      >
                        <option value="">Standard Shipping</option>
                        {(settings?.shippingClasses || []).map((sc) => (
                          <option key={sc.id} value={sc.slug}>
                            {sc.name} (+{formatINR(sc.surcharge)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#4A3F35] mb-1">Tax Class</label>
                      <select
                        value={form.taxClass}
                        onChange={(e) => setForm((prev) => ({...prev, taxClass: e.target.value}))}
                        className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      >
                        {(settings?.tax.classes || []).map((tc) => (
                          <option key={tc.id} value={tc.slug}>
                            {tc.name} ({tc.ratePercent}%)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#4A3F35] mb-1">
                        Product Tax Mode ({TAX_MODE_OPTIONS.length} Global &amp; India Rules)
                      </label>
                      <select
                        value={form.taxMode}
                        onChange={(e) =>
                          setForm((prev) => ({...prev, taxMode: e.target.value as TaxMode}))
                        }
                        className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      >
                        {(
                          [
                            'Standard',
                            'India & Global Discount Before Tax',
                            'Post-Tax Discount & Rebates',
                            'Mixed & Export',
                          ] as const
                        ).map((grp) => (
                          <optgroup key={grp} label={grp}>
                            {TAX_MODE_OPTIONS.filter((o) => o.group === grp).map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      {(() => {
                        const meta = getTaxModeMeta(form.taxMode);
                        return (
                          <div className="mt-1.5 p-2 rounded border border-[#E4D9C8] bg-[#FAF7F2] text-[11px] space-y-0.5 text-[#4A3F35]">
                            <p className="font-semibold text-[#7A241D]">
                              {meta.shortLabel} · <span className="font-normal text-[#6B5E52]">{meta.countries}</span>
                            </p>
                            <p>{meta.description}</p>
                            <p className="font-mono-tabular text-[10px] text-[#2E6F40] font-semibold">
                              Example: {meta.formulaExample}
                            </p>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">SKU</label>
                      <input
                        type="text"
                        value={form.sku}
                        onChange={(e) => setForm((prev) => ({...prev, sku: e.target.value}))}
                        className="w-full px-3 py-2 text-sm font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        Origin
                      </label>
                      <input
                        type="text"
                        value={form.origin}
                        onChange={(e) => setForm((prev) => ({...prev, origin: e.target.value}))}
                        className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        Dimensions ({settings?.currency.dimensionUnit || 'cm'})
                      </label>
                      <input
                        type="text"
                        value={form.weightOrSize}
                        onChange={(e) =>
                          setForm((prev) => ({...prev, weightOrSize: e.target.value}))
                        }
                        className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                      />
                    </div>
                  </div>

                  {/* Shiprocket Catalog Compatibility & Parcel Dimensions */}
                  <div className="p-4 border border-[#E4D9C8] rounded-lg bg-[#FAF7F2] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#7A241D]">
                          Shiprocket Product Sync &amp; Parcel Dimensions
                        </h3>
                        <p className="text-[11px] text-[#6B5E52]">
                          Used for automatic Shiprocket SKU push, GST HSN mapping, and live India/Global shipping calculation.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {form.shiprocketSync.syncStatus && (
                          <span className="px-2 py-0.5 text-[11px] font-mono-tabular rounded border border-[#E4D9C8] bg-white text-[#4A3F35]">
                            Status: {form.shiprocketSync.syncStatus}
                            {form.shiprocketSync.shiprocketProductId
                              ? ` (${form.shiprocketSync.shiprocketProductId})`
                              : ''}
                          </span>
                        )}
                        {form.id && (
                          <button
                            type="button"
                            disabled={syncingShiprocketProd}
                            onClick={() => void handleSyncSingleProductShiprocket()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer disabled:opacity-50"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>
                              {syncingShiprocketProd ? 'Syncing...' : 'Sync Product to Shiprocket'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
                      <div className="col-span-2 sm:col-span-1">
                        <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                          HSN Code
                        </label>
                        <input
                          type="text"
                          value={form.shiprocketSync.hsnCode}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              shiprocketSync: {...prev.shiprocketSync, hsnCode: e.target.value},
                            }))
                          }
                          placeholder="71179090"
                          className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                          Length (cm)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={form.shiprocketSync.lengthCm}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              shiprocketSync: {
                                ...prev.shiprocketSync,
                                lengthCm: Number(e.target.value) || 15,
                              },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                          Breadth (cm)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={form.shiprocketSync.breadthCm}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              shiprocketSync: {
                                ...prev.shiprocketSync,
                                breadthCm: Number(e.target.value) || 12,
                              },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                          Height (cm)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={form.shiprocketSync.heightCm}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              shiprocketSync: {
                                ...prev.shiprocketSync,
                                heightCm: Number(e.target.value) || 8,
                              },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-[#1F1A16] pb-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.shiprocketSync.enabled}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              shiprocketSync: {...prev.shiprocketSync, enabled: e.target.checked},
                            }))
                          }
                        />
                        <span>Auto-Sync SKU</span>
                      </label>
                    </div>
                  </div>

                  {/* Option Groups (Attributes) + Variation Matrix & Galleries */}
                  <div className="pt-4 border-t border-[#E4D9C8] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#1F1A16]">
                          Product Option Groups (Size, Color &amp; Swatches)
                        </h3>
                        <p className="text-[11px] text-[#6B5E52]">
                          Create separate options like Size (Small, Medium, Large) and Color (Red,
                          Blue, Yellow) with inbuilt color codes, uploaded images, and visibility
                          toggles.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              productType: 'variable',
                              attributes: [
                                ...prev.attributes,
                                {
                                  name: 'Size',
                                  options: ['Small', 'Medium', 'Large'],
                                  terms: [{label: 'Small'}, {label: 'Medium'}, {label: 'Large'}],
                                  usedForVariations: true,
                                  visibleInSpecs: true,
                                  displayStyle: 'dropdown',
                                },
                              ],
                            }))
                          }
                          className="px-2.5 py-1 text-[11px] font-semibold bg-[#F3ECE1] hover:bg-[#EAE0CF] text-[#1F1A16] border border-[#CDBEAA] rounded cursor-pointer"
                        >
                          + Preset Size
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              productType: 'variable',
                              attributes: [
                                ...prev.attributes,
                                {
                                  name: 'Color',
                                  options: ['Red', 'Blue', 'Yellow'],
                                  terms: [
                                    {label: 'Red', colorCode: '#DC2626'},
                                    {label: 'Blue', colorCode: '#2563EB'},
                                    {label: 'Yellow', colorCode: '#EAB308'},
                                  ],
                                  usedForVariations: true,
                                  visibleInSpecs: true,
                                  displayStyle: 'swatch_dropdown',
                                },
                              ],
                            }))
                          }
                          className="px-2.5 py-1 text-[11px] font-semibold bg-[#F3ECE1] hover:bg-[#EAE0CF] text-[#1F1A16] border border-[#CDBEAA] rounded cursor-pointer"
                        >
                          + Preset Color
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              attributes: [
                                ...prev.attributes,
                                {
                                  name: '',
                                  options: ['Option 1'],
                                  terms: [{label: 'Option 1'}],
                                  usedForVariations: true,
                                  visibleInSpecs: true,
                                  displayStyle: 'swatch_dropdown',
                                },
                              ],
                            }))
                          }
                          className="px-2.5 py-1 text-[11px] font-semibold bg-[#7A241D] text-white rounded cursor-pointer"
                        >
                          + Add Option Group
                        </button>
                      </div>
                    </div>

                    {form.attributes.map((attr, aIdx) => {
                      const terms = getAttrTermsList(attr);
                      const updateTerms = (nextTerms: AttributeOptionTerm[]) => {
                        const next = [...form.attributes];
                        next[aIdx] = {
                          ...attr,
                          terms: nextTerms,
                          options: nextTerms.map((t) => t.label).filter(Boolean),
                        };
                        setForm((prev) => ({...prev, attributes: next}));
                      };

                      return (
                        <div
                          key={aIdx}
                          className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#DFC48C] space-y-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={attr.name}
                              placeholder="Option Group Name (e.g. Size, Color)"
                              onChange={(e) => {
                                const next = [...form.attributes];
                                next[aIdx] = {...attr, name: e.target.value};
                                setForm((prev) => ({...prev, attributes: next}));
                              }}
                              className="flex-1 min-w-[160px] px-2.5 py-1.5 border border-[#CDBEAA] rounded bg-white font-semibold"
                            />
                            <select
                              value={attr.displayStyle || 'swatch_dropdown'}
                              onChange={(e) => {
                                const next = [...form.attributes];
                                next[aIdx] = {
                                  ...attr,
                                  displayStyle: e.target.value as ProductAttribute['displayStyle'],
                                };
                                setForm((prev) => ({...prev, attributes: next}));
                              }}
                              className="px-2.5 py-1.5 border border-[#CDBEAA] rounded bg-white font-medium"
                            >
                              <option value="swatch_dropdown">Dropdown + Color/Image Swatches</option>
                              <option value="dropdown">Dropdown Only</option>
                              <option value="buttons">Button / Swatch Pills</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  attributes: prev.attributes.filter((_, i) => i !== aIdx),
                                }))
                              }
                              className="p-1.5 text-[#7A241D] hover:bg-white rounded cursor-pointer"
                              aria-label="Remove option group"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-[11px] bg-white px-3 py-2 rounded border border-[#E4D9C8]">
                            <label className="inline-flex items-center gap-1.5 font-semibold text-[#1F1A16] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={attr.usedForVariations !== false}
                                onChange={(e) => {
                                  const next = [...form.attributes];
                                  next[aIdx] = {...attr, usedForVariations: e.target.checked};
                                  setForm((prev) => ({...prev, attributes: next}));
                                }}
                                className="accent-[#7A241D]"
                              />
                              <span>Show on Product to Select (Variation Dropdown)</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-[#4A3F35] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={attr.visibleInSpecs !== false}
                                onChange={(e) => {
                                  const next = [...form.attributes];
                                  next[aIdx] = {...attr, visibleInSpecs: e.target.checked};
                                  setForm((prev) => ({...prev, attributes: next}));
                                }}
                                className="accent-[#7A241D]"
                              />
                              <span>Visible in Specifications Tab</span>
                            </label>
                          </div>

                          <div className="space-y-2">
                            {terms.map((term, tIdx) => (
                              <div
                                key={tIdx}
                                className="p-2.5 rounded-lg bg-white border border-[#E4D9C8] space-y-2"
                              >
                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                                  <input
                                    type="text"
                                    value={term.label}
                                    placeholder="Option Value (e.g. Small, Red)"
                                    onChange={(e) => {
                                      const nextT = [...terms];
                                      nextT[tIdx] = {...term, label: e.target.value};
                                      updateTerms(nextT);
                                    }}
                                    className="sm:col-span-4 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-semibold"
                                  />
                                  <input
                                    type="number"
                                    value={term.priceDelta ?? ''}
                                    placeholder="Extra Price +/- ₹"
                                    onChange={(e) => {
                                      const nextT = [...terms];
                                      nextT[tIdx] = {
                                        ...term,
                                        priceDelta:
                                          e.target.value === '' ? undefined : Number(e.target.value),
                                      };
                                      updateTerms(nextT);
                                    }}
                                    className="sm:col-span-2 px-2 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] tabular-nums"
                                  />
                                  <div className="sm:col-span-5 flex flex-wrap items-center gap-1.5">
                                    <label className="inline-flex items-center gap-1 px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2] cursor-pointer">
                                      <input
                                        type="color"
                                        value={term.colorCode || '#DC2626'}
                                        onChange={(e) => {
                                          const nextT = [...terms];
                                          nextT[tIdx] = {...term, colorCode: e.target.value};
                                          updateTerms(nextT);
                                        }}
                                        className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
                                      />
                                      <span className="font-mono-tabular text-[10px] text-[#4A3F35]">
                                        {term.colorCode || 'Color'}
                                      </span>
                                    </label>
                                    <select
                                      aria-label="Inbuilt color preset"
                                      value={term.colorCode || ''}
                                      onChange={(e) => {
                                        const nextT = [...terms];
                                        nextT[tIdx] = {
                                          ...term,
                                          colorCode: e.target.value || undefined,
                                        };
                                        updateTerms(nextT);
                                      }}
                                      className="px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2] text-[10px]"
                                    >
                                      <option value="">Inbuilt Colors...</option>
                                      {INBUILT_COLOR_PALETTE.map((c) => (
                                        <option key={c.hex} value={c.hex}>
                                          {c.name} ({c.hex})
                                        </option>
                                      ))}
                                    </select>
                                    {term.colorCode && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const nextT = [...terms];
                                          nextT[tIdx] = {...term, colorCode: undefined};
                                          updateTerms(nextT);
                                        }}
                                        className="text-[10px] text-[#7A241D] hover:underline cursor-pointer"
                                      >
                                        Clear
                                      </button>
                                    )}
                                  </div>
                                  <div className="sm:col-span-1 flex justify-end">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateTerms(terms.filter((_, i) => i !== tIdx))
                                      }
                                      className="p-1 text-[#8C7E70] hover:text-[#7A241D] cursor-pointer"
                                      aria-label="Remove option value"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {term.imageUrl && (
                                    <div className="w-8 h-8 rounded overflow-hidden border border-[#E4D9C8] shrink-0">
                                      <ResilientImage
                                        src={term.imageUrl}
                                        alt={term.label}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  )}
                                  <input
                                    type="text"
                                    value={term.imageUrl || ''}
                                    placeholder="Option image URL (auto-swaps gallery when selected)"
                                    onChange={(e) => {
                                      const nextT = [...terms];
                                      nextT[tIdx] = {...term, imageUrl: e.target.value};
                                      updateTerms(nextT);
                                    }}
                                    className="flex-1 min-w-[180px] px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2] text-[11px]"
                                  />
                                  <label className="px-2 py-1 bg-[#FAF7F2] border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                                    Upload Option Img
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp"
                                      onChange={(e) =>
                                        void handleCmsImageUpload(
                                          `opt-img-${aIdx}-${tIdx}`,
                                          e,
                                          (url) => {
                                            const nextT = [...terms];
                                            nextT[tIdx] = {
                                              ...nextT[tIdx],
                                              imageUrl: url,
                                              galleryUrls: [
                                                url,
                                                ...(nextT[tIdx].galleryUrls || []).filter(
                                                  (u) => u !== url,
                                                ),
                                              ],
                                            };
                                            updateTerms(nextT);
                                          },
                                        )
                                      }
                                      className="sr-only"
                                    />
                                  </label>
                                  <label className="px-2 py-1 bg-[#FAF7F2] border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                                    + Option Gallery ({term.galleryUrls?.length || 0})
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp"
                                      onChange={(e) =>
                                        void handleCmsImageUpload(
                                          `opt-gal-${aIdx}-${tIdx}`,
                                          e,
                                          (url) => {
                                            const nextT = [...terms];
                                            const currGal = nextT[tIdx].galleryUrls || [];
                                            nextT[tIdx] = {
                                              ...nextT[tIdx],
                                              imageUrl: nextT[tIdx].imageUrl || url,
                                              galleryUrls: [...currGal, url],
                                            };
                                            updateTerms(nextT);
                                          },
                                        )
                                      }
                                      className="sr-only"
                                    />
                                  </label>
                                </div>
                                {(term.galleryUrls || []).length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {(term.galleryUrls || []).map((gUrl, gIdx) => (
                                      <div
                                        key={`${gUrl}-${gIdx}`}
                                        className="relative w-10 h-10 rounded border border-[#E4D9C8] overflow-hidden bg-[#FAF7F2]"
                                      >
                                        <ResilientImage
                                          src={gUrl}
                                          alt={term.label}
                                          className="w-full h-full object-cover"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const nextT = [...terms];
                                            nextT[tIdx] = {
                                              ...term,
                                              galleryUrls: (term.galleryUrls || []).filter(
                                                (_, i) => i !== gIdx,
                                              ),
                                            };
                                            updateTerms(nextT);
                                          }}
                                          className="absolute top-0 right-0 bg-black/70 text-white text-[9px] px-1 cursor-pointer"
                                        >
                                          ×
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}

                            <button
                              type="button"
                              onClick={() => updateTerms([...terms, {label: 'New Value'}])}
                              className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
                            >
                              + Add Value to {attr.name || 'Option Group'}
                            </button>

                            <div className="pt-2 border-t border-[#E4D9C8]">
                              <SizeChartEditorPanel
                                heading={`Size Chart Attached to Option "${attr.name || 'Size'}"`}
                                subtitle="Load Shoes, Shirt, T-Shirt, Kurta or Custom chart directly for this option group."
                                value={attr.sizeChart}
                                defaultOptionName={attr.name || 'Size'}
                                onChange={(sc) => {
                                  const next = [...form.attributes];
                                  next[aIdx] = {...attr, sizeChart: sc};
                                  setForm((prev) => ({...prev, attributes: next}));
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {/* Variations Matrix Generator & Individual Variations */}
                    <div className="pt-3 border-t border-[#E4D9C8]">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <span className="text-xs font-semibold text-[#4A3F35]">
                          Product Variations &amp; Variation Galleries (Auto-Swaps on Color/Option Select)
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {form.attributes.some(
                            (a) =>
                              a.name.trim() &&
                              a.usedForVariations !== false &&
                              getAttrTermsList(a).some((t) => t.label.trim()),
                          ) && (
                            <button
                              type="button"
                              onClick={() => {
                                const activeAttrs = form.attributes.filter(
                                  (a) =>
                                    a.name.trim() &&
                                    a.usedForVariations !== false &&
                                    getAttrTermsList(a).some((t) => t.label.trim()),
                                );
                                if (activeAttrs.length === 0) return;

                                type ComboEntry = {
                                  attrs: Record<string, string>;
                                  terms: Array<{attrName: string; term: AttributeOptionTerm}>;
                                };
                                let combos: ComboEntry[] = [{attrs: {}, terms: []}];
                                for (const attr of activeAttrs) {
                                  const cleanTerms = getAttrTermsList(attr).filter((t) =>
                                    t.label.trim(),
                                  );
                                  const nextCombos: ComboEntry[] = [];
                                  for (const c of combos) {
                                    for (const term of cleanTerms) {
                                      nextCombos.push({
                                        attrs: {...c.attrs, [attr.name.trim()]: term.label.trim()},
                                        terms: [...c.terms, {attrName: attr.name.trim(), term}],
                                      });
                                    }
                                  }
                                  combos = nextCombos;
                                }

                                const generated: ProductVariant[] = combos
                                  .slice(0, 48)
                                  .map((combo, cIdx) => {
                                    const label = Object.entries(combo.attrs)
                                      .map(([, val]) => val)
                                      .join(' / ');
                                    const existing = form.variants.find(
                                      (ev) =>
                                        ev.attributes &&
                                        Object.entries(combo.attrs).every(
                                          ([k, v]) =>
                                            String(ev.attributes?.[k] || '').toLowerCase() ===
                                            v.toLowerCase(),
                                        ),
                                    );
                                    const termWithColor = combo.terms.find((t) => t.term.colorCode);
                                    const termWithImg = combo.terms.find((t) => t.term.imageUrl);
                                    const combinedGallery: string[] = [];
                                    for (const entry of combo.terms) {
                                      if (entry.term.imageUrl && !combinedGallery.includes(entry.term.imageUrl)) {
                                        combinedGallery.push(entry.term.imageUrl);
                                      }
                                      for (const g of entry.term.galleryUrls || []) {
                                        if (g && !combinedGallery.includes(g)) combinedGallery.push(g);
                                      }
                                    }
                                    const sumDelta = combo.terms.reduce(
                                      (acc, e) => acc + (e.term.priceDelta || 0),
                                      0,
                                    );
                                    return {
                                      id: existing?.id || `var-${Date.now().toString().slice(-4)}-${cIdx + 1}`,
                                      label: existing?.label || label,
                                      priceDelta: existing?.priceDelta ?? sumDelta,
                                      stock: existing?.stock ?? Number(form.stock || 10),
                                      sku:
                                        existing?.sku ||
                                        `${form.sku || 'ADV'}-${Object.values(combo.attrs)
                                          .map((v) => v.slice(0, 3).toUpperCase())
                                          .join('-')}`,
                                      colorCode: existing?.colorCode || termWithColor?.term.colorCode,
                                      imageUrl: existing?.imageUrl || termWithImg?.term.imageUrl,
                                      galleryUrls:
                                        existing?.galleryUrls && existing.galleryUrls.length > 0
                                          ? existing.galleryUrls
                                          : combinedGallery,
                                      attributes: combo.attrs,
                                      enabled: existing ? existing.enabled !== false : true,
                                    };
                                  });
                                setForm((prev) => ({
                                  ...prev,
                                  productType: 'variable',
                                  variants: generated,
                                }));
                                setFeedbackMsg(
                                  `Generated ${generated.length} variation combinations from Option Groups.`,
                                );
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-[#1F1A16] hover:bg-[#342B24] text-white rounded cursor-pointer"
                            >
                              ⚡ Generate Combinations from Options
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                variants: [
                                  ...prev.variants,
                                  {
                                    id: `var-${Date.now().toString().slice(-4)}`,
                                    label: 'New Option',
                                    priceDelta: 0,
                                    stock: 10,
                                    galleryUrls: [],
                                    enabled: true,
                                  },
                                ],
                              }))
                            }
                            className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
                          >
                            + Add Variation
                          </button>
                        </div>
                      </div>
                      <div className="space-y-3">
                        {form.variants.map((v, idx) => (
                          <div
                            key={v.id}
                            className={`p-3 rounded-lg border space-y-2 text-xs ${
                              v.enabled === false
                                ? 'bg-[#F3ECE1]/60 border-[#CDBEAA] opacity-75'
                                : 'bg-[#FAF7F2] border-[#E4D9C8]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#E4D9C8]">
                              <label className="inline-flex items-center gap-1.5 font-semibold text-[#1F1A16] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={v.enabled !== false}
                                  onChange={(e) => {
                                    const next = [...form.variants];
                                    next[idx] = {...v, enabled: e.target.checked};
                                    setForm((prev) => ({...prev, variants: next}));
                                  }}
                                  className="accent-[#7A241D]"
                                />
                                <span>
                                  {v.enabled !== false
                                    ? 'Visible & Selectable on Product'
                                    : 'Hidden on Product (Disabled)'}
                                </span>
                              </label>
                              <div className="flex items-center gap-2">
                                <label className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[#E4D9C8] rounded cursor-pointer">
                                  <input
                                    type="color"
                                    value={v.colorCode || '#7A241D'}
                                    onChange={(e) => {
                                      const next = [...form.variants];
                                      next[idx] = {...v, colorCode: e.target.value};
                                      setForm((prev) => ({...prev, variants: next}));
                                    }}
                                    className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer"
                                  />
                                  <span className="text-[10px] font-mono-tabular">
                                    {v.colorCode || 'Color'}
                                  </span>
                                </label>
                                {form.variants.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setForm((prev) => ({
                                        ...prev,
                                        variants: prev.variants.filter((_, i) => i !== idx),
                                      }))
                                    }
                                    className="p-1 text-[#8C7E70] hover:text-[#7A241D] cursor-pointer"
                                    aria-label="Remove option"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {form.attributes.some(
                              (a) => a.name.trim() && getAttrTermsList(a).some((t) => t.label.trim()),
                            ) && (
                              <div className="flex flex-wrap gap-2">
                                {form.attributes
                                  .filter(
                                    (a) =>
                                      a.name.trim() &&
                                      getAttrTermsList(a).some((t) => t.label.trim()),
                                  )
                                  .map((attr) => (
                                    <label key={attr.name} className="inline-flex items-center gap-1.5 text-[11px]">
                                      <span className="font-semibold text-[#6B5E52]">{attr.name}:</span>
                                      <select
                                        value={v.attributes?.[attr.name] || ''}
                                        onChange={(e) => {
                                          const next = [...form.variants];
                                          next[idx] = {
                                            ...v,
                                            attributes: {
                                              ...(v.attributes || {}),
                                              [attr.name]: e.target.value,
                                            },
                                          };
                                          setForm((prev) => ({...prev, variants: next}));
                                        }}
                                        className="px-2 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                                      >
                                        <option value="">Any {attr.name}</option>
                                        {getAttrTermsList(attr)
                                          .filter((t) => t.label.trim())
                                          .map((t) => (
                                            <option key={t.label} value={t.label}>
                                              {t.label}
                                            </option>
                                          ))}
                                      </select>
                                    </label>
                                  ))}
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                              <input
                                type="text"
                                value={v.label}
                                placeholder="Variant label (e.g. Medium / Red)"
                                onChange={(e) => {
                                  const next = [...form.variants];
                                  next[idx] = {...v, label: e.target.value};
                                  setForm((prev) => ({...prev, variants: next}));
                                }}
                                className="sm:col-span-5 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white font-semibold"
                              />
                              <input
                                type="number"
                                value={v.priceDelta}
                                placeholder="Price +/- ₹"
                                onChange={(e) => {
                                  const next = [...form.variants];
                                  next[idx] = {...v, priceDelta: Number(e.target.value || 0)};
                                  setForm((prev) => ({...prev, variants: next}));
                                }}
                                className="sm:col-span-2 px-2.5 py-1.5 tabular-nums border border-[#E4D9C8] rounded bg-white"
                              />
                              <input
                                type="number"
                                min={0}
                                value={v.stock ?? ''}
                                placeholder="Var Stock"
                                onChange={(e) => {
                                  const next = [...form.variants];
                                  next[idx] = {
                                    ...v,
                                    stock: e.target.value === '' ? undefined : Number(e.target.value),
                                  };
                                  setForm((prev) => ({...prev, variants: next}));
                                }}
                                className="sm:col-span-2 px-2.5 py-1.5 tabular-nums border border-[#E4D9C8] rounded bg-white"
                              />
                              <input
                                type="text"
                                value={v.sku || ''}
                                placeholder="Var SKU"
                                onChange={(e) => {
                                  const next = [...form.variants];
                                  next[idx] = {...v, sku: e.target.value};
                                  setForm((prev) => ({...prev, variants: next}));
                                }}
                                className="sm:col-span-3 px-2.5 py-1.5 font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                              />
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={v.imageUrl || ''}
                                placeholder="Variant primary image URL"
                                onChange={(e) => {
                                  const next = [...form.variants];
                                  next[idx] = {...v, imageUrl: e.target.value};
                                  setForm((prev) => ({...prev, variants: next}));
                                }}
                                className="flex-1 min-w-[200px] px-2.5 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                              />
                              <label className="px-2.5 py-1 bg-white border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                                Upload Main Variant Img
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  onChange={(e) =>
                                    void handleCmsImageUpload(`var-img-${v.id}`, e, (url) => {
                                      setForm((prev) => {
                                        const next = [...prev.variants];
                                        next[idx] = {
                                          ...next[idx],
                                          imageUrl: url,
                                          galleryUrls: [
                                            url,
                                            ...(next[idx].galleryUrls || []).filter((u) => u !== url),
                                          ],
                                        };
                                        return {...prev, variants: next};
                                      });
                                    })
                                  }
                                  className="sr-only"
                                />
                              </label>
                              <label className="px-2.5 py-1 bg-white border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                                + Add to Variant Gallery ({v.galleryUrls?.length || 0})
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  onChange={(e) =>
                                    void handleCmsImageUpload(`var-gal-${v.id}`, e, (url) => {
                                      setForm((prev) => {
                                        const next = [...prev.variants];
                                        const currGal = next[idx].galleryUrls || [];
                                        next[idx] = {
                                          ...next[idx],
                                          imageUrl: next[idx].imageUrl || url,
                                          galleryUrls: [...currGal, url],
                                        };
                                        return {...prev, variants: next};
                                      });
                                    })
                                  }
                                  className="sr-only"
                                />
                              </label>
                            </div>

                            {(v.galleryUrls || []).length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {(v.galleryUrls || []).map((gUrl, gIdx) => (
                                  <div key={`${gUrl}-${gIdx}`} className="relative w-11 h-11 rounded border border-[#E4D9C8] overflow-hidden bg-white">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openAdminImageLightbox(
                                          v.galleryUrls || [],
                                          gIdx,
                                          `${form.name || 'Product'} · ${v.label}`,
                                        )
                                      }
                                      className="w-full h-full block cursor-zoom-in"
                                      title="View full variant image"
                                    >
                                      <ResilientImage src={gUrl} alt={v.label} className="w-full h-full object-contain" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = [...form.variants];
                                        next[idx] = {
                                          ...v,
                                          galleryUrls: (v.galleryUrls || []).filter((_, i) => i !== gIdx),
                                        };
                                        setForm((prev) => ({...prev, variants: next}));
                                      }}
                                      className="absolute top-0 right-0 bg-black/70 text-white text-[9px] px-1 cursor-pointer"
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Custom Product Specifications, Custom Product Tabs & Product Tags */}
                  <div className="pt-4 border-t border-[#E4D9C8] space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#1F1A16]">
                          Custom Product Specifications, Tabs &amp; Tags
                        </h3>
                        <p className="text-[11px] text-[#6B5E52]">
                          Pick a reusable Spec &amp; Tab Template or add custom specification rows, custom product tabs, and tags for this product. Any blank value is automatically hidden on the public product page.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('spec_templates')}
                        className="text-[11px] font-semibold text-[#7A241D] hover:underline cursor-pointer"
                      >
                        Manage Spec Templates →
                      </button>
                    </div>

                    <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-6">
                          <label className="block font-semibold text-[#4A3F35] mb-1">
                            Load Saved Spec &amp; Tab Template
                          </label>
                          <select
                            value={form.specTemplateId}
                            onChange={(e) => {
                              const chosenId = e.target.value;
                              const tpl = (settings?.savedProductSpecTemplates || []).find(
                                (item) => item.id === chosenId,
                              );
                              if (!tpl) {
                                setForm((prev) => ({...prev, specTemplateId: chosenId}));
                                return;
                              }
                              setForm((prev) => {
                                const mergedSpecs: ProductCustomSpecItem[] = [...prev.customSpecs];
                                for (const fld of tpl.fields) {
                                  if (!fld.label.trim()) continue;
                                  const existingIdx = mergedSpecs.findIndex(
                                    (s) => s.label.trim().toLowerCase() === fld.label.trim().toLowerCase(),
                                  );
                                  if (existingIdx === -1) {
                                    mergedSpecs.push({
                                      id: `cspec-${fld.key || Date.now().toString(36)}-${mergedSpecs.length}`,
                                      label: fld.label.trim(),
                                      value: (fld.defaultValue || '').trim(),
                                    });
                                  } else if (!mergedSpecs[existingIdx].value.trim() && fld.defaultValue) {
                                    mergedSpecs[existingIdx] = {
                                      ...mergedSpecs[existingIdx],
                                      value: fld.defaultValue.trim(),
                                    };
                                  }
                                }
                                let nextTabs = [...prev.customTabs];
                                if (
                                  tpl.tabTitle?.trim() &&
                                  !nextTabs.some(
                                    (t) =>
                                      t.title.trim().toLowerCase() ===
                                      tpl.tabTitle!.trim().toLowerCase(),
                                  )
                                ) {
                                  nextTabs = [
                                    ...nextTabs,
                                    {
                                      id: `tab-${Date.now().toString(36)}`,
                                      title: tpl.tabTitle.trim(),
                                      content: '',
                                      specs: [],
                                    },
                                  ];
                                }
                                const existingTags = prev.tagsText
                                  .split(',')
                                  .map((t) => t.trim())
                                  .filter(Boolean);
                                const mergedTags = Array.from(
                                  new Set([
                                    ...existingTags,
                                    ...(tpl.defaultTags || []).map((t) => t.trim()).filter(Boolean),
                                  ]),
                                );
                                return {
                                  ...prev,
                                  specTemplateId: chosenId,
                                  customSpecs: mergedSpecs,
                                  customTabs: nextTabs,
                                  tagsText: mergedTags.join(', '),
                                };
                              });
                            }}
                            className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                          >
                            <option value="">-- Select Reusable Spec Template (Optional) --</option>
                            {(settings?.savedProductSpecTemplates || []).map((tpl) => (
                              <option key={tpl.id} value={tpl.id}>
                                {tpl.name}
                                {tpl.categoryHint ? ` (${tpl.categoryHint})` : ''}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-6">
                          <label className="block font-semibold text-[#4A3F35] mb-1">
                            Product Tags (comma-separated)
                          </label>
                          <input
                            type="text"
                            value={form.tagsText}
                            onChange={(e) => setForm((prev) => ({...prev, tagsText: e.target.value}))}
                            placeholder="nepal, shiva, meditation, lab-certified"
                            className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                          />
                        </div>
                      </div>

                      {/* Specification Key-Value Rows */}
                      <div className="space-y-2 pt-2 border-t border-[#E4D9C8]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#1F1A16]">
                            Product Specification Fields ({form.customSpecs.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                customSpecs: [
                                  ...prev.customSpecs,
                                  {
                                    id: `cspec-${Date.now().toString(36)}-${prev.customSpecs.length}`,
                                    label: '',
                                    value: '',
                                  },
                                ],
                              }))
                            }
                            className="px-2.5 py-1 font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded cursor-pointer"
                          >
                            + Add Spec Row
                          </button>
                        </div>

                        {form.customSpecs.length === 0 ? (
                          <p className="text-[11px] text-[#6B5E52] italic">
                            No custom specification rows yet. Select a Spec Template above or click &quot;+ Add Spec Row&quot;.
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {form.customSpecs.map((spec, sIdx) => (
                              <div key={`cs-${sIdx}`} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                                <input
                                  type="text"
                                  value={spec.label}
                                  onChange={(e) => {
                                    const next = [...form.customSpecs];
                                    next[sIdx] = {...spec, label: e.target.value};
                                    setForm((prev) => ({...prev, customSpecs: next}));
                                  }}
                                  placeholder="Spec Label (e.g. Lab Report)"
                                  className="sm:col-span-5 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white font-semibold"
                                />
                                <input
                                  type="text"
                                  value={spec.value}
                                  onChange={(e) => {
                                    const next = [...form.customSpecs];
                                    next[sIdx] = {...spec, value: e.target.value};
                                    setForm((prev) => ({...prev, customSpecs: next}));
                                  }}
                                  placeholder="Spec Value (leave blank to hide on product page)"
                                  className="sm:col-span-6 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm((prev) => ({
                                      ...prev,
                                      customSpecs: prev.customSpecs.filter((_, idx) => idx !== sIdx),
                                    }))
                                  }
                                  className="sm:col-span-1 px-2 py-1.5 bg-white border border-[#E4D9C8] text-[#7A241D] rounded cursor-pointer"
                                  aria-label="Remove specification row"
                                >
                                  <Trash2 className="w-3.5 h-3.5 mx-auto" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Built-in Product Tab Names, Enable/Disable, Delete & Layout Style */}
                      <div className="space-y-3 pt-2 border-t border-[#E4D9C8]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#1F1A16]">
                            Product Tab Layout &amp; Built-in Tab Names
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(
                              [
                                ['default', 'Theme Default'],
                                ['horizontal', 'Horizontal'],
                                ['vertical', 'Vertical'],
                                ['zigzag', 'Zig-Zag'],
                                ['circle', 'Circle'],
                              ] as Array<[ProductTabLayoutMode, string]>
                            ).map(([modeKey, modeLabel]) => {
                              const active = (form.productTabsConfig?.layout || 'default') === modeKey;
                              return (
                                <button
                                  key={modeKey}
                                  type="button"
                                  onClick={() =>
                                    setForm((prev) => ({
                                      ...prev,
                                      productTabsConfig: {
                                        ...prev.productTabsConfig,
                                        layout: modeKey,
                                      },
                                    }))
                                  }
                                  className={`px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer whitespace-nowrap ${
                                    active
                                      ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                      : 'bg-[#FAF7F2] text-[#4A3F35] border-[#E4D9C8] hover:border-[#9A6F26]'
                                  }`}
                                >
                                  {modeLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          {(
                            [
                              ['significance', 'Sacred Significance'],
                              ['specs', 'Specifications & Tags'],
                              ['vidhi', 'Wearing Vidhi'],
                            ] as const
                          ).map(([tabKey, defaultTitle]) => {
                            const cfg = form.productTabsConfig?.[tabKey] || {
                              title: defaultTitle,
                              enabled: true,
                              deleted: false,
                            };
                            const patchTab = (patch: Partial<typeof cfg>) =>
                              setForm((prev) => ({
                                ...prev,
                                productTabsConfig: {
                                  ...prev.productTabsConfig,
                                  [tabKey]: {
                                    ...(prev.productTabsConfig?.[tabKey] || {
                                      title: defaultTitle,
                                      enabled: true,
                                      deleted: false,
                                    }),
                                    ...patch,
                                  },
                                },
                              }));
                            return (
                              <div
                                key={tabKey}
                                className={`flex flex-wrap items-center gap-2 p-2.5 rounded-lg border ${
                                  cfg.deleted
                                    ? 'bg-[#F8F4F0] border-dashed border-[#D8CBB8] opacity-75'
                                    : cfg.enabled === false
                                      ? 'bg-[#F5F2EE] border-[#E4D9C8] opacity-75'
                                      : 'bg-white border-[#E4D9C8]'
                                }`}
                              >
                                <input
                                  type="text"
                                  disabled={Boolean(cfg.deleted)}
                                  value={cfg.title}
                                  onChange={(e) => patchTab({title: e.target.value})}
                                  placeholder={defaultTitle}
                                  className="flex-1 min-w-[180px] px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-semibold disabled:opacity-60"
                                />
                                {cfg.deleted ? (
                                  <>
                                    <span className="text-[11px] font-medium text-[#7A241D]">
                                      Deleted from product
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => patchTab({deleted: false, enabled: true})}
                                      className="px-2.5 py-1.5 text-[11px] font-semibold bg-[#1F1A16] text-white rounded cursor-pointer whitespace-nowrap"
                                    >
                                      Restore Tab
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4A3F35] cursor-pointer whitespace-nowrap px-1">
                                      <input
                                        type="checkbox"
                                        checked={cfg.enabled !== false}
                                        onChange={(e) => patchTab({enabled: e.target.checked})}
                                        className="w-3.5 h-3.5 accent-[#7A241D]"
                                      />
                                      <span>{cfg.enabled !== false ? 'Enabled' : 'Disabled'}</span>
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => patchTab({deleted: true, enabled: false})}
                                      className="px-2.5 py-1.5 text-[11px] font-semibold border border-[#E4D9C8] rounded text-[#7A241D] hover:bg-[#FDF2F2] cursor-pointer whitespace-nowrap"
                                    >
                                      Delete Tab
                                    </button>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Custom Product Tabs */}
                      <div className="space-y-2.5 pt-2 border-t border-[#E4D9C8]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#1F1A16]">
                            Custom Product Page Tabs ({form.customTabs.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                customTabs: [
                                  ...prev.customTabs,
                                  {
                                    id: `ctab-${Date.now().toString(36)}`,
                                    title: '',
                                    content: '',
                                    enabled: true,
                                    specs: [],
                                  },
                                ],
                              }))
                            }
                            className="px-2.5 py-1 font-semibold bg-[#7A241D] text-white rounded cursor-pointer"
                          >
                            + Add Custom Tab
                          </button>
                        </div>

                        {form.customTabs.length === 0 ? (
                          <p className="text-[11px] text-[#6B5E52] italic">
                            Add product-specific tabs (e.g. Authenticity Certificate, Wash Care, Box Contents). Blank tabs are hidden automatically on the storefront.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {form.customTabs.map((tab, tIdx) => (
                              <div
                                key={tab.id}
                                className={`p-3 rounded-lg bg-white border border-[#E4D9C8] space-y-2.5 ${
                                  tab.enabled === false ? 'opacity-70' : ''
                                }`}
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="text"
                                    value={tab.title}
                                    onChange={(e) => {
                                      const next = [...form.customTabs];
                                      next[tIdx] = {...tab, title: e.target.value};
                                      setForm((prev) => ({...prev, customTabs: next}));
                                    }}
                                    placeholder="Tab Title (e.g. Material & Certification)"
                                    className="flex-1 min-w-[160px] px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-semibold"
                                  />
                                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4A3F35] cursor-pointer whitespace-nowrap px-1">
                                    <input
                                      type="checkbox"
                                      checked={tab.enabled !== false}
                                      onChange={(e) => {
                                        const next = [...form.customTabs];
                                        next[tIdx] = {...tab, enabled: e.target.checked};
                                        setForm((prev) => ({...prev, customTabs: next}));
                                      }}
                                      className="w-3.5 h-3.5 accent-[#7A241D]"
                                    />
                                    <span>{tab.enabled !== false ? 'On' : 'Off'}</span>
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...form.customTabs];
                                      next[tIdx] = {
                                        ...tab,
                                        specs: [
                                          ...(tab.specs || []),
                                          {
                                            id: `tspec-${Date.now().toString(36)}-${(tab.specs || []).length}`,
                                            label: '',
                                            value: '',
                                          },
                                        ],
                                      };
                                      setForm((prev) => ({...prev, customTabs: next}));
                                    }}
                                    className="px-2.5 py-1.5 border border-[#CDBEAA] rounded bg-[#FAF7F2] font-semibold cursor-pointer"
                                  >
                                    + Tab Spec
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setForm((prev) => ({
                                        ...prev,
                                        customTabs: prev.customTabs.filter((_, idx) => idx !== tIdx),
                                      }))
                                    }
                                    className="px-2.5 py-1.5 border border-[#E4D9C8] rounded text-[#7A241D] cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                                <AutoExpandTextarea
                                  minRows={2}
                                  value={tab.content}
                                  onChange={(e) => {
                                    const next = [...form.customTabs];
                                    next[tIdx] = {...tab, content: e.target.value};
                                    setForm((prev) => ({...prev, customTabs: next}));
                                  }}
                                  placeholder="Tab description content (leave blank if only showing tab specs or hiding this tab)..."
                                  className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                />
                                {(tab.specs || []).length > 0 && (
                                  <div className="space-y-1.5 pt-1">
                                    {(tab.specs || []).map((sp, spIdx) => (
                                      <div key={`${tab.id}-sp-${spIdx}`} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                                        <input
                                          type="text"
                                          value={sp.label}
                                          onChange={(e) => {
                                            const next = [...form.customTabs];
                                            const specs = [...(tab.specs || [])];
                                            specs[spIdx] = {...sp, label: e.target.value};
                                            next[tIdx] = {...tab, specs};
                                            setForm((prev) => ({...prev, customTabs: next}));
                                          }}
                                          placeholder="Label"
                                          className="sm:col-span-5 px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                        />
                                        <input
                                          type="text"
                                          value={sp.value}
                                          onChange={(e) => {
                                            const next = [...form.customTabs];
                                            const specs = [...(tab.specs || [])];
                                            specs[spIdx] = {...sp, value: e.target.value};
                                            next[tIdx] = {...tab, specs};
                                            setForm((prev) => ({...prev, customTabs: next}));
                                          }}
                                          placeholder="Value (blank hidden)"
                                          className="sm:col-span-6 px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const next = [...form.customTabs];
                                            next[tIdx] = {
                                              ...tab,
                                              specs: (tab.specs || []).filter((_, i) => i !== spIdx),
                                            };
                                            setForm((prev) => ({...prev, customTabs: next}));
                                          }}
                                          className="sm:col-span-1 px-2 py-1 border border-[#E4D9C8] rounded text-[#7A241D] cursor-pointer"
                                        >
                                          ×
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Product Organization: Tags, Upsells, Cross-Sells & SEO */}
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2.5">
                    Tags, Upsells, Cross-Sells &amp; SEO
                  </h2>
                  <div>
                    <label className="block font-semibold mb-1">Tags (comma-separated)</label>
                    <input
                      value={form.tagsText}
                      onChange={(e) => setForm((prev) => ({...prev, tagsText: e.target.value}))}
                      placeholder="nepal, shiva, meditation, lab-certified"
                      className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="font-semibold mb-1.5">Upsells (Shown on Product Page):</p>
                      <div className="max-h-28 overflow-y-auto p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] space-y-1">
                        {products
                          .filter((p) => p.id !== form.id)
                          .map((p) => (
                            <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={form.upsellProductIds.includes(p.id)}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    upsellProductIds: e.target.checked
                                      ? [...prev.upsellProductIds, p.id]
                                      : prev.upsellProductIds.filter((id) => id !== p.id),
                                  }))
                                }
                                className="accent-[#7A241D]"
                              />
                              <span className="truncate">{p.name}</span>
                            </label>
                          ))}
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold mb-1.5">Cross-Sells (Shown in Cart/Checkout):</p>
                      <div className="max-h-28 overflow-y-auto p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] space-y-1">
                        {products
                          .filter((p) => p.id !== form.id)
                          .map((p) => (
                            <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={form.crossSellProductIds.includes(p.id)}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    crossSellProductIds: e.target.checked
                                      ? [...prev.crossSellProductIds, p.id]
                                      : prev.crossSellProductIds.filter((id) => id !== p.id),
                                  }))
                                }
                                className="accent-[#7A241D]"
                              />
                              <span className="truncate">{p.name}</span>
                            </label>
                          ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F3ECE1]">
                    <input
                      value={form.seoFocusKeyword}
                      onChange={(e) => setForm((prev) => ({...prev, seoFocusKeyword: e.target.value}))}
                      placeholder="SEO Focus Keyword"
                      className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                    <input
                      value={form.seoMetaTitle}
                      onChange={(e) => setForm((prev) => ({...prev, seoMetaTitle: e.target.value}))}
                      placeholder="SEO Meta Title"
                      className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                    <AutoExpandTextarea
                      minRows={2}
                      value={form.seoMetaDescription}
                      onChange={(e) =>
                        setForm((prev) => ({...prev, seoMetaDescription: e.target.value}))
                      }
                      placeholder="SEO Meta Description"
                      className="sm:col-span-2 px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-6">
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2.5">
                    <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                      <ImagePlus className="w-4 h-4 text-[#9A6F26]" />
                      <span>Product Picture &amp; Gallery</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        openAdminImageLightbox(
                          [form.imageUrl, ...form.galleryUrls],
                          0,
                          form.name || 'Product Image Preview',
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8] hover:border-[#7A241D] text-[11px] font-semibold text-[#1F1A16] cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5 text-[#7A241D]" />
                      <span>Full Preview</span>
                    </button>
                  </div>

                  <ProductImageFrame
                    src={form.imageUrl}
                    alt={form.name || 'Product preview'}
                    floatingIcons={form.floatingIcons}
                    seed={form.id || form.name || 'admin-preview'}
                    aspectClass="aspect-[1200/896]"
                    targetWidth={1200}
                    targetHeight={896}
                    forceShowIcons={Boolean(form.floatingIcons?.enabled)}
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      openAdminImageLightbox(
                        [form.imageUrl, ...form.galleryUrls],
                        0,
                        form.name || 'Product Image Preview',
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openAdminImageLightbox(
                          [form.imageUrl, ...form.galleryUrls],
                          0,
                          form.name || 'Product Image Preview',
                        );
                      }
                    }}
                    className="group w-full rounded-lg border border-[#E4D9C8] bg-[#F3ECE1] cursor-zoom-in"
                  >
                    <span className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded bg-white/90 text-[#1F1A16] border border-[#E4D9C8] text-[10px] font-semibold shadow-xs tabular-nums">
                      1200 × 896 Auto-Fit
                    </span>
                    <span className="absolute bottom-2 right-2 z-20 inline-flex items-center gap-1 px-2 py-1 rounded bg-white/90 text-[#1F1A16] border border-[#E4D9C8] text-[10px] font-semibold shadow-xs">
                      <ZoomIn className="w-3 h-3" />
                      <span>Click to view full image</span>
                    </span>
                  </ProductImageFrame>

                  <div className="flex flex-wrap gap-2">
                    <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1F1A16] bg-[#F3ECE1] hover:bg-[#EAE0CF] border border-[#CDBEAA] rounded-md cursor-pointer transition-colors">
                      <UploadCloud className="w-4 h-4 text-[#7A241D]" />
                      <span>{uploadingImage ? 'Uploading...' : 'Upload Main Photo'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        openMediaPicker('image', (url) =>
                          setForm((prev) => ({...prev, imageUrl: url})),
                        )
                      }
                      className="px-3 py-2.5 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#DFC99B] rounded-md cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Select from Media Library
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#6B5E52] mb-1">
                      Or Image Path / URL
                    </label>
                    <input
                      type="text"
                      value={form.imageUrl}
                      onChange={(e) => setForm((prev) => ({...prev, imageUrl: e.target.value}))}
                      className="w-full px-3 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>

                  <ImageMotionControl
                    imageUrl={form.imageUrl}
                    value={form.imageMotion}
                    onChange={(nextMotion) =>
                      setForm((prev) => ({...prev, imageMotion: nextMotion}))
                    }
                    label="360° View & Image Motion (Rotate / Jump / Hover)"
                    compact
                  />

                  <div className="pt-2 border-t border-[#F3ECE1] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#4A3F35]">
                        Extra Gallery Images ({form.galleryUrls.length})
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            openMediaPicker('image', (url) =>
                              setForm((prev) => ({
                                ...prev,
                                galleryUrls: prev.galleryUrls.includes(url)
                                  ? prev.galleryUrls
                                  : [...prev.galleryUrls, url],
                              })),
                            )
                          }
                          className="text-[#4A3F35] hover:text-[#7A241D] font-semibold cursor-pointer"
                        >
                          Media Library
                        </button>
                        <label className="text-[#7A241D] font-semibold cursor-pointer">
                          + Upload Photo
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) =>
                              void handleCmsImageUpload('prod-gal', e, (url) =>
                                setForm((prev) => ({
                                  ...prev,
                                  galleryUrls: [...prev.galleryUrls, url],
                                })),
                              )
                            }
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>
                    {form.galleryUrls.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {form.galleryUrls.map((url, idx) => (
                          <div key={`${url}-${idx}`} className="relative w-12 h-12 rounded border border-[#E4D9C8] overflow-hidden bg-[#FAF7F2]">
                            <button
                              type="button"
                              onClick={() =>
                                openAdminImageLightbox(
                                  [form.imageUrl, ...form.galleryUrls],
                                  idx + 1,
                                  form.name || 'Product Gallery',
                                )
                              }
                              className="w-full h-full block cursor-zoom-in"
                              title="Click to preview full image"
                            >
                              <ResilientImage src={url} alt="Gallery" className="w-full h-full object-contain" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  galleryUrls: prev.galleryUrls.filter((_, i) => i !== idx),
                                }))
                              }
                              className="absolute top-0 right-0 bg-black/70 text-white text-[9px] px-1 cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <FloatingIconsPicker
                    value={form.floatingIcons}
                    onChange={(next) => setForm((prev) => ({...prev, floatingIcons: next}))}
                  />

                  <div>
                    <p className="text-[11px] font-medium text-[#6B5E52] mb-1.5">
                      Quick Studio Assets:
                    </p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {PRESET_STUDIO_IMAGES.map((img) => (
                        <button
                          key={img.url}
                          type="button"
                          title={img.label}
                          onClick={() => setForm((prev) => ({...prev, imageUrl: img.url}))}
                          className={`aspect-square rounded overflow-hidden border cursor-pointer ${
                            form.imageUrl === img.url
                              ? 'border-[#7A241D] ring-1 ring-[#7A241D]'
                              : 'border-[#E4D9C8]'
                          }`}
                        >
                          <ResilientImage
                            src={img.url}
                            alt={img.label}
                            className="w-full h-full object-contain bg-[#FAF7F2]"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2.5">
                    Category &amp; Visibility
                  </h2>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Category
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm((prev) => ({...prev, category: e.target.value}))}
                      className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    >
                      {(settings?.homepage.categories || []).map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                      {form.category &&
                        !(settings?.homepage.categories || []).some(
                          (c) => c.name.toLowerCase() === form.category.toLowerCase(),
                        ) && <option value={form.category}>{form.category}</option>}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Highlight Text
                    </label>
                    <input
                      type="text"
                      value={form.badge}
                      onChange={(e) => setForm((prev) => ({...prev, badge: e.target.value}))}
                      className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Publish Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm((prev) => ({...prev, status: e.target.value as ProductStatus}))
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    >
                      <option value="published">Published (Visible in Store)</option>
                      <option value="draft">Draft (Hidden)</option>
                    </select>
                  </div>

                  {/* Paired Product Offer / Multi-Currency Add-On Builder */}
                  {(() => {
                    const rawEnabledCurr =
                      settings?.currency?.enabledCurrencies &&
                      settings.currency.enabledCurrencies.length > 0
                        ? settings.currency.enabledCurrencies
                        : DEFAULT_CURRENCY_CONFIG.enabledCurrencies;
                    const activeCurrCodes: CurrencyCode[] = rawEnabledCurr.filter(
                      (c): c is CurrencyCode => ['INR', 'USD', 'EUR', 'GBP'].includes(c),
                    );
                    const activeRates: Record<CurrencyCode, number> =
                      settings?.currency?.rates || DEFAULT_CURRENCY_CONFIG.rates;
                    const primaryCurr: CurrencyCode = activeCurrCodes[0] || 'INR';
                    const q = offerSearchQuery.trim().toLowerCase();
                    const attachedIds = new Set(form.productOffers.map((o) => o.offerProductId));
                    const offerMatches = products
                      .filter((p) => p.id !== form.id && !attachedIds.has(p.id))
                      .filter((p) => {
                        if (!q) return true;
                        return (
                          p.name.toLowerCase().includes(q) ||
                          p.sku.toLowerCase().includes(q) ||
                          p.category.toLowerCase().includes(q)
                        );
                      })
                      .slice(0, 8);

                    const buildOriginalPricesMap = (
                      targetProduct: Product,
                    ): Partial<Record<CurrencyCode, number>> => {
                      const map: Partial<Record<CurrencyCode, number>> = {};
                      for (const code of activeCurrCodes) {
                        const rate = activeRates[code] ?? 1;
                        map[code] =
                          code === 'INR'
                            ? Math.round(targetProduct.salePrice)
                            : Math.round(targetProduct.salePrice * rate * 100) / 100;
                      }
                      return map;
                    };

                    return (
                      <div className="pt-3 border-t border-[#F3ECE1] space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#1F1A16] flex items-center gap-1.5">
                            <Gift className="w-3.5 h-3.5 text-[#7A241D]" />
                            <span>Paired Product Offer</span>
                          </span>
                          <span className="text-[10px] text-[#6B5E52]">
                            {activeCurrCodes.join(' · ')}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6B5E52] leading-snug">
                          Search an existing product to pair with this listing. Original price loads
                          first across activated currencies; override per currency or set Free.
                        </p>

                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-[#8C7E70] absolute left-2.5 top-2.5 pointer-events-none" />
                          <input
                            type="text"
                            value={offerSearchQuery}
                            onChange={(e) => setOfferSearchQuery(e.target.value)}
                            placeholder="Search product by name, SKU, or category..."
                            className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2] focus:bg-white focus:outline-none focus:border-[#7A241D]"
                          />
                        </div>

                        {(q.length > 0 || form.productOffers.length === 0) && offerMatches.length > 0 && (
                          <div className="max-h-44 overflow-y-auto border border-[#E4D9C8] rounded-md divide-y divide-[#F3ECE1] bg-white">
                            {offerMatches.map((cand) => (
                              <button
                                key={cand.id}
                                type="button"
                                onClick={() => {
                                  const newId = `offer-${Date.now().toString(36)}-${Math.random()
                                    .toString(36)
                                    .slice(2, 6)}`;
                                  const origPrices = buildOriginalPricesMap(cand);
                                  const newOffer: ProductOfferConfig = {
                                    id: newId,
                                    offerProductId: cand.id,
                                    isFree: false,
                                    offerPriceInr: cand.salePrice,
                                    currencyPrices: origPrices,
                                    prepaidOnly: false,
                                    label: 'Paired Product Offer',
                                  };
                                  setForm((prev) => ({
                                    ...prev,
                                    productOffers: [...prev.productOffers, newOffer],
                                  }));
                                  setOfferActiveCurrencyByRow((prev) => ({
                                    ...prev,
                                    [newId]: primaryCurr,
                                  }));
                                  setOfferSearchQuery('');
                                }}
                                className="w-full px-2.5 py-2 flex items-center gap-2.5 text-left hover:bg-[#FAF7F2] cursor-pointer"
                              >
                                <ResilientImage
                                  src={cand.imageUrl}
                                  alt={cand.name}
                                  className="w-8 h-8 rounded object-cover shrink-0 border border-[#E4D9C8]"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-[11px] font-semibold text-[#1F1A16] truncate">
                                    {cand.name}
                                  </p>
                                  <p className="text-[10px] text-[#6B5E52] truncate">
                                    {cand.sku} · {cand.category} ·{' '}
                                    {formatCurrency(cand.salePrice, primaryCurr, activeRates)}
                                  </p>
                                </div>
                                <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#7A241D] text-white rounded shrink-0">
                                  + Add
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        {q.length > 0 && offerMatches.length === 0 && (
                          <p className="text-[11px] text-[#8C7E70] italic">
                            No matching products found for &ldquo;{offerSearchQuery}&rdquo;.
                          </p>
                        )}

                        {form.productOffers.length > 0 && (
                          <div className="space-y-2.5 pt-1">
                            {form.productOffers.map((offer) => {
                              const offerProd = products.find((p) => p.id === offer.offerProductId);
                              const activeTabCurr: CurrencyCode =
                                offerActiveCurrencyByRow[offer.id] &&
                                activeCurrCodes.includes(offerActiveCurrencyByRow[offer.id])
                                  ? offerActiveCurrencyByRow[offer.id]
                                  : primaryCurr;
                              const origInr = offerProd?.salePrice ?? offer.offerPriceInr ?? 0;
                              const currentValForTab =
                                offer.currencyPrices?.[activeTabCurr] ??
                                (activeTabCurr === 'INR'
                                  ? Math.round(origInr)
                                  : Math.round(origInr * (activeRates[activeTabCurr] ?? 1) * 100) /
                                    100);
                              const displayInfo = resolveProductOfferDisplay(
                                offer,
                                offerProd,
                                primaryCurr,
                                activeRates,
                              );

                              return (
                                <div
                                  key={offer.id}
                                  className="border border-[#E4D9C8] rounded-lg p-2.5 bg-[#FAF7F2] space-y-2"
                                >
                                  <div className="flex items-start gap-2">
                                    {offerProd && (
                                      <ResilientImage
                                        src={offerProd.imageUrl}
                                        alt={offerProd.name}
                                        className="w-9 h-9 rounded object-cover shrink-0 border border-[#E4D9C8]"
                                      />
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <p className="text-xs font-semibold text-[#1F1A16] truncate">
                                        {offerProd ? offerProd.name : offer.offerProductId}
                                      </p>
                                      <p className="text-[10px] text-[#6B5E52]">
                                        Orig:{' '}
                                        {offerProd
                                          ? formatCurrency(offerProd.salePrice, primaryCurr, activeRates)
                                          : formatINR(offer.offerPriceInr)}{' '}
                                        · Offer:{' '}
                                        <strong className="text-[#2E6F40]">
                                          {displayInfo.formattedOfferPrice}
                                        </strong>
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setForm((prev) => ({
                                          ...prev,
                                          productOffers: prev.productOffers.filter(
                                            (o) => o.id !== offer.id,
                                          ),
                                        }))
                                      }
                                      aria-label="Remove product offer"
                                      className="p-1 text-[#8C7E70] hover:text-[#7A241D] cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  {/* Small Price Tabs across activated currencies + Free */}
                                  <div className="flex flex-wrap items-center gap-1">
                                    {activeCurrCodes.map((code) => {
                                      const selected = !offer.isFree && activeTabCurr === code;
                                      return (
                                        <button
                                          key={code}
                                          type="button"
                                          onClick={() => {
                                            setOfferActiveCurrencyByRow((prev) => ({
                                              ...prev,
                                              [offer.id]: code,
                                            }));
                                            setForm((prev) => ({
                                              ...prev,
                                              productOffers: prev.productOffers.map((o) => {
                                                if (o.id !== offer.id) return o;
                                                const nextPrices = {...(o.currencyPrices || {})};
                                                if (
                                                  typeof nextPrices[code] !== 'number' &&
                                                  offerProd
                                                ) {
                                                  Object.assign(
                                                    nextPrices,
                                                    buildOriginalPricesMap(offerProd),
                                                  );
                                                }
                                                return {
                                                  ...o,
                                                  isFree: false,
                                                  offerPriceInr:
                                                    nextPrices.INR ??
                                                    o.offerPriceInr ??
                                                    offerProd?.salePrice ??
                                                    0,
                                                  currencyPrices: nextPrices,
                                                };
                                              }),
                                            }));
                                          }}
                                          className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                                            selected
                                              ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                              : 'bg-white text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                                          }`}
                                        >
                                          {code} ({CURRENCY_META[code].symbol})
                                        </button>
                                      );
                                    })}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setForm((prev) => ({
                                          ...prev,
                                          productOffers: prev.productOffers.map((o) =>
                                            o.id === offer.id
                                              ? {...o, isFree: true}
                                              : o,
                                          ),
                                        }))
                                      }
                                      className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                                        offer.isFree
                                          ? 'bg-[#2E6F40] text-white border-[#2E6F40]'
                                          : 'bg-white text-[#2E6F40] border-[#E4D9C8] hover:border-[#2E6F40]'
                                      }`}
                                    >
                                      Free
                                    </button>
                                  </div>

                                  {offer.isFree ? (
                                    <div className="px-2.5 py-1.5 rounded bg-[#EAF5ED] border border-[#B4DBC0] text-[11px] text-[#2E6F40] font-medium">
                                      Offered FREE (0 across all activated currencies)
                                    </div>
                                  ) : (
                                    <div className="space-y-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[11px] font-semibold text-[#4A3F35] shrink-0">
                                          {activeTabCurr} ({CURRENCY_META[activeTabCurr].symbol}):
                                        </span>
                                        <input
                                          type="number"
                                          min="0"
                                          step={activeTabCurr === 'INR' ? '1' : '0.01'}
                                          value={currentValForTab}
                                          onChange={(e) => {
                                            const rawNum = Number(e.target.value);
                                            const safeVal = Number.isFinite(rawNum)
                                              ? Math.max(0, rawNum)
                                              : 0;
                                            setForm((prev) => ({
                                              ...prev,
                                              productOffers: prev.productOffers.map((o) => {
                                                if (o.id !== offer.id) return o;
                                                const nextPrices = {
                                                  ...(o.currencyPrices || {}),
                                                  [activeTabCurr]: safeVal,
                                                };
                                                const rateForTab = activeRates[activeTabCurr] ?? 1;
                                                const derivedInr =
                                                  activeTabCurr === 'INR'
                                                    ? safeVal
                                                    : rateForTab > 0
                                                      ? Math.round((safeVal / rateForTab) * 100) /
                                                        100
                                                      : o.offerPriceInr;
                                                return {
                                                  ...o,
                                                  isFree: false,
                                                  offerPriceInr:
                                                    activeTabCurr === 'INR'
                                                      ? safeVal
                                                      : typeof nextPrices.INR === 'number'
                                                        ? nextPrices.INR
                                                        : derivedInr,
                                                  currencyPrices: nextPrices,
                                                };
                                              }),
                                            }));
                                          }}
                                          className="flex-1 min-w-0 px-2 py-1 text-xs border border-[#E4D9C8] rounded bg-white tabular-nums"
                                        />
                                        {offerProd && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const origMap = buildOriginalPricesMap(offerProd);
                                              setForm((prev) => ({
                                                ...prev,
                                                productOffers: prev.productOffers.map((o) =>
                                                  o.id === offer.id
                                                    ? {
                                                        ...o,
                                                        isFree: false,
                                                        offerPriceInr: offerProd.salePrice,
                                                        currencyPrices: origMap,
                                                      }
                                                    : o,
                                                ),
                                              }));
                                            }}
                                            className="px-2 py-1 text-[10px] font-medium border border-[#E4D9C8] bg-white hover:bg-[#F3ECE1] rounded text-[#4A3F35] shrink-0 cursor-pointer"
                                          >
                                            Orig Price
                                          </button>
                                        )}
                                      </div>

                                      <div className="flex flex-wrap gap-1.5 text-[10px] text-[#6B5E52]">
                                        {activeCurrCodes.map((code) => {
                                          const val = offer.currencyPrices?.[code];
                                          const shown =
                                            typeof val === 'number'
                                              ? formatDirectCurrency(val, code)
                                              : offerProd
                                                ? formatCurrency(
                                                    offerProd.salePrice,
                                                    code,
                                                    activeRates,
                                                  )
                                                : formatCurrency(
                                                    offer.offerPriceInr,
                                                    code,
                                                    activeRates,
                                                  );
                                          return (
                                            <span
                                              key={code}
                                              className="px-1.5 py-0.5 rounded bg-white border border-[#E4D9C8] tabular-nums"
                                            >
                                              {code}: {shown}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}

                                  <label className="flex items-center gap-2 text-[11px] text-[#4A3F35] cursor-pointer pt-0.5">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(offer.prepaidOnly)}
                                      onChange={(e) =>
                                        setForm((prev) => ({
                                          ...prev,
                                          productOffers: prev.productOffers.map((o) =>
                                            o.id === offer.id
                                              ? {...o, prepaidOnly: e.target.checked}
                                              : o,
                                          ),
                                        }))
                                      }
                                      className="accent-[#7A241D]"
                                    />
                                    <span>Unlock only on Prepaid Online payment</span>
                                  </label>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <label className="flex items-center gap-2.5 text-xs text-[#1F1A16] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm((prev) => ({...prev, featured: e.target.checked}))}
                      className="accent-[#7A241D]"
                    />
                    <span>Feature in Storefront Highlights</span>
                  </label>

                  {/* Per-Product Add-to-Cart & Buy-Now ON/OFF Overrides */}
                  <div className="pt-3 border-t border-[#F3ECE1] space-y-2.5 text-xs">
                    <p className="font-semibold text-[#1F1A16]">
                      Add to Cart &amp; Buy Now Button Controls
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-[#6B5E52] mb-1">Add to Cart</label>
                        <select
                          value={form.showAddToCartOverride}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              showAddToCartOverride: e.target.value as ProductCtaOverride,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        >
                          <option value="inherit">Inherit Global Setting</option>
                          <option value="show">Force ON (Show)</option>
                          <option value="hide">Force OFF (Hide)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#6B5E52] mb-1">Buy Now Button</label>
                        <select
                          value={form.showBuyNowOverride}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              showBuyNowOverride: e.target.value as ProductCtaOverride,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        >
                          <option value="inherit">Inherit Global Setting</option>
                          <option value="show">Force ON (Show)</option>
                          <option value="hide">Force OFF (Hide)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div>
                        <label className="block text-[10px] text-[#6B5E52] mb-0.5">PDP Style (1-100)</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          placeholder="Global"
                          value={form.productPageStyleId}
                          onChange={(e) =>
                            setForm((prev) => ({...prev, productPageStyleId: e.target.value}))
                          }
                          className="w-full px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#6B5E52] mb-0.5">Desc Style (1-100)</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          placeholder="Global"
                          value={form.productDescriptionStyleId}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              productDescriptionStyleId: e.target.value,
                            }))
                          }
                          className="w-full px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#6B5E52] mb-0.5">Review Style (1-100)</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          placeholder="Global"
                          value={form.productReviewStyleId}
                          onChange={(e) =>
                            setForm((prev) => ({...prev, productReviewStyleId: e.target.value}))
                          }
                          className="w-full px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Single-Product Dedicated Size Chart (Inside Product) */}
                {(settings?.savedSizeCharts || []).length > 0 && (
                  <div className="bg-white border border-[#E4D9C8] rounded-xl p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <label className="font-semibold text-[#1F1A16]">
                        Load from Saved Size Charts Library
                      </label>
                      <button
                        type="button"
                        onClick={() => setActiveTab('size_charts')}
                        className="text-[11px] font-semibold text-[#7A241D] hover:underline cursor-pointer"
                      >
                        Manage Size Charts →
                      </button>
                    </div>
                    <select
                      value={form.sizeChartId}
                      onChange={(e) => {
                        const chosenId = e.target.value;
                        const entry = (settings?.savedSizeCharts || []).find(
                          (c) => c.id === chosenId,
                        );
                        setForm((prev) => ({
                          ...prev,
                          sizeChartId: chosenId,
                          sizeChart: entry ? structuredClone(entry.chart) : prev.sizeChart,
                        }));
                      }}
                      className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    >
                      <option value="">-- Custom / Product Specific Size Chart --</option>
                      {(settings?.savedSizeCharts || []).map((sc) => (
                        <option key={sc.id} value={sc.id}>
                          {sc.name}
                          {sc.categoryHint ? ` (${sc.categoryHint})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <SizeChartEditorPanel
                  heading="Single Size Chart Inside Product"
                  subtitle="Create a dedicated size guide for shoes, shirts, t-shirts, kurtas, rings, or custom dimensions."
                  value={form.sizeChart}
                  optionNames={form.attributes.map((a) => a.name.trim()).filter(Boolean)}
                  onChange={(sc) => setForm((prev) => ({...prev, sizeChart: sc}))}
                />

                <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2.5">
                    <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                      Countdown Offer Timer
                    </h2>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A241D] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.countdownEnabled}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            countdownEnabled: e.target.checked,
                            countdownEndsAt:
                              e.target.checked && !prev.countdownEndsAt
                                ? new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
                                : prev.countdownEndsAt,
                          }))
                        }
                        className="accent-[#7A241D]"
                      />
                      <span>{form.countdownEnabled ? 'ON' : 'OFF'}</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Timer Heading Label
                    </label>
                    <input
                      type="text"
                      value={form.countdownLabel}
                      onChange={(e) =>
                        setForm((prev) => ({...prev, countdownLabel: e.target.value}))
                      }
                      placeholder="Sacred Offer Ends In"
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Ends At (Date &amp; Time)
                    </label>
                    <input
                      type="datetime-local"
                      value={toDatetimeLocalValue(form.countdownEndsAt)}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          countdownEndsAt: e.target.value
                            ? new Date(e.target.value).toISOString()
                            : '',
                        }))
                      }
                      className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* TAB 3A: Front Page Theme Studio (500 Designs + 9 Demo Previews) */}
        {activeTab === 'front_page_theme' && settings && (
          <FrontPageTheme500Tab
            settings={settings}
            setSettings={setSettings}
            saving={savingSettings}
            onSaveSettings={handleSaveSettings}
            onFeedback={setFeedbackMsg}
          />
        )}

        {/* TAB 3A2: Category Page Studio (200 Styles & Mobile Customizer) */}
        {activeTab === 'category_page_studio' && settings && (
          <CategoryPage200Tab
            settings={settings}
            setSettings={setSettings}
            saving={savingSettings}
            onSaveSettings={handleSaveSettings}
            onFeedback={setFeedbackMsg}
          />
        )}

        {/* TAB 3B: Home Page Edit (Banners, Categories, Story & Testimonials CMS) */}
        {activeTab === 'homepage' && settings && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                  Home Page Edit · Banners, Categories &amp; Testimonials
                </h1>
                <p className="text-sm text-[#6B5E52]">
                  Manage every Home Page section, upload media, and jump straight to any section&apos;s
                  dedicated color palette in the Color &amp; Size Studio.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => jumpToColorSection('home_colors')}
                  className="px-4 py-2.5 text-xs font-semibold text-[#7A241D] bg-white border border-[#DFC99B] hover:bg-[#FAF7F2] rounded-md cursor-pointer whitespace-nowrap"
                >
                  Open Color &amp; Size Studio →
                </button>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => handleSaveSettings(settings)}
                  className="px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
                >
                  {savingSettings ? 'Saving...' : 'Save Home Page Changes'}
                </button>
              </div>
            </div>

            <TopHeaderCmsEditorCard
              settings={settings}
              setSettings={setSettings}
              onSaveSettings={handleSaveSettings}
              savingSettings={savingSettings}
              onJumpToColorSection={jumpToColorSection}
            />

            {/* 0. Store Identity, Brand Logo & Server-Month Festival Backdrop */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                    Store Identity, Brand Logo &amp; Server-Month Festival Backdrop
                  </h2>
                  <p className="text-xs text-[#6B5E52]">
                    Manage your Website Name, Website Tagline, Header Image/Emblem Logo with 4-side
                    padding, and seasonal ambient effects.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => jumpToColorSection('logo_colors')}
                    className="px-3 py-1.5 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer whitespace-nowrap"
                  >
                    Change / Set Logo Color →
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToColorSection('header_footer')}
                    className="px-3 py-1.5 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer whitespace-nowrap"
                  >
                    Change Header Color →
                  </button>
                </div>
              </div>

              {/* Website Name & Website Tagline (Moved here from Store Settings) */}
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D9C8] space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Website Name (Linked Across Header, All Pages, SEO, Emails &amp; Invoices) *
                    </label>
                    <input
                      type="text"
                      value={settings.websiteName}
                      onChange={(e) => setSettings({...settings, websiteName: e.target.value})}
                      placeholder="e.g. Advitya Sanatani"
                      className="w-full px-3 py-2 text-sm font-semibold border border-[#E4D9C8] rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="block text-xs font-semibold text-[#4A3F35]">
                        Website Tagline (Leave blank to hide tagline everywhere)
                      </label>
                      {(settings.websiteTagline ||
                        settings.homepage.brandLogoStyle?.subtitleTextOverride) && (
                        <button
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              websiteTagline: '',
                              homepage: {
                                ...settings.homepage,
                                brandLogoStyle: {
                                  ...DEFAULT_BRAND_LOGO_STYLE,
                                  ...(settings.homepage.brandLogoStyle || {}),
                                  subtitleTextOverride: '',
                                },
                              },
                            })
                          }
                          className="text-[11px] font-semibold text-[#7A241D] hover:underline cursor-pointer"
                        >
                          Clear Tagline
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={settings.websiteTagline}
                      onChange={(e) => setSettings({...settings, websiteTagline: e.target.value})}
                      placeholder="Leave empty for no tagline text"
                      className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-white"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[#6B5E52]">
                  {settings.websiteTagline.trim()
                    ? `Active tagline shown in header, footer strip, and page titles: "${settings.websiteTagline.trim()}"`
                    : 'Tagline is currently empty — no tagline text will appear in the header, footer, or page title.'}
                  {settings.homepage.brandLogoStyle?.subtitleTextOverride?.trim()
                    ? ` (Note: Header Logo Custom Subtext override "${settings.homepage.brandLogoStyle.subtitleTextOverride.trim()}" is currently active below.)`
                    : ''}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  {/* Live Header Logo Preview */}
                  <div className="p-4 rounded-xl border border-[#DFC99B] bg-[#FAF7F2] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A6F26]">
                        Live Header Brand Lockup Preview
                      </span>
                      <span className="text-[10px] text-[#6B5E52]">
                        {settings.homepage.brandLogoStyle?.displayMode || 'icon_with_text'}
                      </span>
                    </div>
                    <div
                      style={{
                        backgroundColor: settings.theme?.headerBgColor || '#FAF7F2',
                        borderColor: settings.theme?.headerBorderColor || '#E4D9C8',
                      }}
                      className="p-3.5 rounded-lg border flex items-center justify-center min-h-[72px] overflow-x-auto"
                    >
                      <BrandLockup
                        websiteName={settings.websiteName}
                        websiteTagline={settings.websiteTagline}
                        brandLogoUrl={settings.homepage.brandLogoUrl}
                        brandLogoPreset={settings.homepage.brandLogoPreset || 'lotus'}
                        logoStyle={settings.homepage.brandLogoStyle}
                        defaultTitleColor={settings.theme?.headerTextColor}
                        defaultSubtextColor={settings.theme?.headerAccentColor}
                      />
                    </div>
                  </div>

                  {/* Brand Display Mode Selector */}
                  {(() => {
                    const activeLogoStyle: BrandLogoStyleConfig = {
                      ...DEFAULT_BRAND_LOGO_STYLE,
                      ...(settings.homepage.brandLogoStyle || {}),
                    };
                    const patchLogoStyle = (patch: Partial<BrandLogoStyleConfig>) =>
                      setSettings({
                        ...settings,
                        homepage: {
                          ...settings.homepage,
                          brandLogoStyle: {
                            ...activeLogoStyle,
                            ...patch,
                          },
                        },
                      });

                    return (
                      <div className="space-y-4">
                        {/* Quick Toggle: Replace Logo Text with Image Logo Only */}
                        <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#DFC99B] bg-[#FAF7F2] cursor-pointer">
                          <div>
                            <p className="text-xs font-semibold text-[#1F1A16]">
                              Replace Logo Text with Image Logo Only
                            </p>
                            <p className="text-[11px] text-[#6B5E52]">
                              Hide Store Name &amp; Tagline text in the header and show only your
                              uploaded Logo Image or chosen emblem.
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={activeLogoStyle.displayMode === 'image_only'}
                            onChange={(e) =>
                              patchLogoStyle({
                                displayMode: e.target.checked ? 'image_only' : 'icon_with_text',
                              })
                            }
                            className="w-4 h-4 accent-[#7A241D] shrink-0"
                          />
                        </label>

                        <div>
                          <label className="block text-xs font-semibold text-[#4A3F35] mb-1.5">
                            Header Logo &amp; Text Display Layout
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                            {(
                              [
                                ['icon_with_text', 'Logo + Text'],
                                ['image_only', 'Image Logo Only'],
                                ['split_horizontal', '1/2 Logo | 1/2 Text'],
                                ['split_vertical', 'Vertical Stack'],
                              ] as Array<[BrandLogoDisplayMode, string]>
                            ).map(([modeKey, modeLabel]) => (
                              <button
                                key={modeKey}
                                type="button"
                                onClick={() => patchLogoStyle({displayMode: modeKey})}
                                className={`px-2.5 py-2 rounded text-[11px] font-semibold border text-center cursor-pointer transition-colors ${
                                  activeLogoStyle.displayMode === modeKey
                                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                    : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8] hover:border-[#B58938]'
                                }`}
                              >
                                {modeLabel}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Image Height, Width, Icon Size & 4-Side Logo Padding */}
                        <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <div className="flex items-center justify-between text-[11px] font-semibold text-[#4A3F35] mb-1">
                                <span>Image Height</span>
                                <span className="font-mono-tabular text-[#7A241D]">
                                  {activeLogoStyle.logoImageSizePx}px
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="range"
                                  min={20}
                                  max={200}
                                  value={activeLogoStyle.logoImageSizePx}
                                  onChange={(e) =>
                                    patchLogoStyle({logoImageSizePx: Number(e.target.value) || 40})
                                  }
                                  className="flex-1 accent-[#7A241D] cursor-pointer"
                                />
                                <input
                                  type="number"
                                  min={20}
                                  max={220}
                                  value={activeLogoStyle.logoImageSizePx}
                                  onChange={(e) =>
                                    patchLogoStyle({
                                      logoImageSizePx: Math.max(
                                        20,
                                        Math.min(220, Number(e.target.value) || 40),
                                      ),
                                    })
                                  }
                                  className="w-14 px-1.5 py-1 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white text-right"
                                />
                              </div>
                            </div>

                            <div>
                              <div className="flex items-center justify-between text-[11px] font-semibold text-[#4A3F35] mb-1">
                                <span>Image Width (0=Auto)</span>
                                <span className="font-mono-tabular text-[#7A241D]">
                                  {(activeLogoStyle.logoImageWidthPx || 0) > 0
                                    ? `${activeLogoStyle.logoImageWidthPx}px`
                                    : 'Auto'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="range"
                                  min={0}
                                  max={360}
                                  value={activeLogoStyle.logoImageWidthPx || 0}
                                  onChange={(e) =>
                                    patchLogoStyle({logoImageWidthPx: Number(e.target.value) || 0})
                                  }
                                  className="flex-1 accent-[#7A241D] cursor-pointer"
                                />
                                <input
                                  type="number"
                                  min={0}
                                  max={480}
                                  value={activeLogoStyle.logoImageWidthPx || 0}
                                  onChange={(e) =>
                                    patchLogoStyle({
                                      logoImageWidthPx: Math.max(
                                        0,
                                        Math.min(480, Number(e.target.value) || 0),
                                      ),
                                    })
                                  }
                                  className="w-14 px-1.5 py-1 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white text-right"
                                />
                              </div>
                            </div>

                            <div>
                              <div className="flex items-center justify-between text-[11px] font-semibold text-[#4A3F35] mb-1">
                                <span>Emblem Icon Size</span>
                                <span className="font-mono-tabular text-[#7A241D]">
                                  {activeLogoStyle.logoIconSizePx}px
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="range"
                                  min={16}
                                  max={96}
                                  value={activeLogoStyle.logoIconSizePx}
                                  onChange={(e) =>
                                    patchLogoStyle({logoIconSizePx: Number(e.target.value) || 24})
                                  }
                                  className="flex-1 accent-[#7A241D] cursor-pointer"
                                />
                                <input
                                  type="number"
                                  min={14}
                                  max={110}
                                  value={activeLogoStyle.logoIconSizePx}
                                  onChange={(e) =>
                                    patchLogoStyle({
                                      logoIconSizePx: Math.max(
                                        14,
                                        Math.min(110, Number(e.target.value) || 24),
                                      ),
                                    })
                                  }
                                  className="w-14 px-1.5 py-1 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white text-right"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Top / Right / Bottom / Left Logo Padding */}
                          <div className="pt-2 border-t border-[#E4D9C8]">
                            <p className="text-[11px] font-semibold text-[#4A3F35] mb-1.5">
                              Logo Padding (Top, Right, Bottom, Left in px)
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {(
                                [
                                  ['logoPaddingTopPx', 'Top'],
                                  ['logoPaddingRightPx', 'Right'],
                                  ['logoPaddingBottomPx', 'Bottom'],
                                  ['logoPaddingLeftPx', 'Left'],
                                ] as Array<[keyof BrandLogoStyleConfig, string]>
                              ).map(([padKey, padLabel]) => (
                                <label
                                  key={padKey}
                                  className="flex items-center justify-between gap-1 px-2 py-1.5 rounded border border-[#E4D9C8] bg-white text-xs"
                                >
                                  <span className="text-[11px] font-semibold text-[#6B5E52]">
                                    {padLabel}
                                  </span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={80}
                                    value={Number(activeLogoStyle[padKey] ?? 0)}
                                    onChange={(e) =>
                                      patchLogoStyle({
                                        [padKey]: Math.max(
                                          0,
                                          Math.min(80, Number(e.target.value) || 0),
                                        ),
                                      } as Partial<BrandLogoStyleConfig>)
                                    }
                                    className="w-12 text-right font-mono-tabular bg-transparent"
                                  />
                                  <span className="text-[10px] text-[#6B5E52]">px</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Text Editor Style Controls for Brand Title & Subtext Below Logo */}
                        {activeLogoStyle.displayMode !== 'image_only' && (
                          <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-3 text-xs">
                            <div className="flex items-center justify-between border-b border-[#E4D9C8] pb-2">
                              <span className="font-semibold text-[#7A241D]">
                                Logo Title &amp; Subtext Typography Editor
                              </span>
                              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1F1A16] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={activeLogoStyle.showSubtext !== false}
                                  onChange={(e) => patchLogoStyle({showSubtext: e.target.checked})}
                                  className="accent-[#7A241D]"
                                />
                                <span>Show Subtext Below Logo</span>
                              </label>
                            </div>

                            {/* Primary Brand Text Controls */}
                            <div className="p-2.5 rounded bg-white border border-[#E4D9C8] space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-[#4A3F35]">
                                  Primary Logo Title Text
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      patchLogoStyle({titleBold: activeLogoStyle.titleBold === false})
                                    }
                                    title="Bold"
                                    className={`w-7 h-6 rounded text-[11px] font-bold border cursor-pointer ${
                                      activeLogoStyle.titleBold !== false
                                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                        : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                                    }`}
                                  >
                                    B
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      patchLogoStyle({titleItalic: !activeLogoStyle.titleItalic})
                                    }
                                    title="Italic"
                                    className={`w-7 h-6 rounded text-[11px] italic font-serif border cursor-pointer ${
                                      activeLogoStyle.titleItalic
                                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                        : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                                    }`}
                                  >
                                    I
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      patchLogoStyle({
                                        titleUnderline: !activeLogoStyle.titleUnderline,
                                      })
                                    }
                                    title="Underline"
                                    className={`w-7 h-6 rounded text-[11px] underline border cursor-pointer ${
                                      activeLogoStyle.titleUnderline
                                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                        : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                                    }`}
                                  >
                                    U
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      patchLogoStyle({
                                        titleUppercase: !activeLogoStyle.titleUppercase,
                                      })
                                    }
                                    title="Uppercase"
                                    className={`px-1.5 h-6 rounded text-[10px] font-bold border cursor-pointer ${
                                      activeLogoStyle.titleUppercase
                                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                        : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                                    }`}
                                  >
                                    AA
                                  </button>
                                </div>
                              </div>
                              <input
                                type="text"
                                value={activeLogoStyle.titleTextOverride || ''}
                                onChange={(e) =>
                                  patchLogoStyle({titleTextOverride: e.target.value})
                                }
                                placeholder={`Default: ${settings.websiteName} (or type custom logo text)`}
                                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                              />
                              <div className="space-y-2">
                                <FontPickerWithPreview
                                  value={activeLogoStyle.titleFont || 'Cormorant Garamond'}
                                  onChange={(nextFont) => patchLogoStyle({titleFont: nextFont})}
                                  bold={activeLogoStyle.titleBold !== false}
                                  onToggleBold={(nextBold) => patchLogoStyle({titleBold: nextBold})}
                                  italic={Boolean(activeLogoStyle.titleItalic)}
                                  onToggleItalic={(nextItalic) => patchLogoStyle({titleItalic: nextItalic})}
                                  previewColor={
                                    activeLogoStyle.titleColor ||
                                    settings.theme?.headerTextColor ||
                                    '#1F1A16'
                                  }
                                  previewSizePx={activeLogoStyle.titleSizePx ?? 24}
                                  defaultSampleText={
                                    activeLogoStyle.titleTextOverride || settings.websiteName || ''
                                  }
                                  compact
                                  ariaLabel="Primary logo title font family"
                                />
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <label className="flex items-center justify-between gap-1 px-2 py-1 rounded border border-[#E4D9C8] bg-[#FAF7F2]">
                                  <span>Size</span>
                                  <input
                                    type="number"
                                    min={12}
                                    max={60}
                                    value={activeLogoStyle.titleSizePx ?? 24}
                                    onChange={(e) =>
                                      patchLogoStyle({
                                        titleSizePx: Math.max(
                                          12,
                                          Math.min(60, Number(e.target.value) || 24),
                                        ),
                                      })
                                    }
                                    className="w-12 text-right font-mono-tabular bg-transparent"
                                  />
                                  <span className="text-[10px] text-[#6B5E52]">px</span>
                                </label>
                                <div className="flex items-center justify-between gap-1 px-2 py-1 rounded border border-[#E4D9C8] bg-[#FAF7F2]">
                                  <span>Color</span>
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="color"
                                      value={
                                        activeLogoStyle.titleColor ||
                                        settings.theme?.headerTextColor ||
                                        '#1F1A16'
                                      }
                                      onChange={(e) => patchLogoStyle({titleColor: e.target.value})}
                                      className="w-6 h-5 cursor-pointer rounded"
                                    />
                                    {activeLogoStyle.titleColor && (
                                      <button
                                        type="button"
                                        onClick={() => patchLogoStyle({titleColor: ''})}
                                        className="text-[10px] text-[#7A241D] hover:underline cursor-pointer"
                                      >
                                        Auto
                                      </button>
                                    )}
                                  </div>
                                </div>
                                </div>
                              </div>
                            </div>

                            {/* Subtext Below Logo Controls */}
                            {activeLogoStyle.showSubtext !== false && (
                              <div className="p-2.5 rounded bg-white border border-[#E4D9C8] space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold text-[#4A3F35]">
                                    Subtext Below Logo
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        patchLogoStyle({
                                          subtextBold: activeLogoStyle.subtextBold === false,
                                        })
                                      }
                                      title="Bold"
                                      className={`w-7 h-6 rounded text-[11px] font-bold border cursor-pointer ${
                                        activeLogoStyle.subtextBold !== false
                                          ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                          : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                                      }`}
                                    >
                                      B
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        patchLogoStyle({subtextItalic: !activeLogoStyle.subtextItalic})
                                      }
                                      title="Italic"
                                      className={`w-7 h-6 rounded text-[11px] italic font-serif border cursor-pointer ${
                                        activeLogoStyle.subtextItalic
                                          ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                          : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                                      }`}
                                    >
                                      I
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        patchLogoStyle({
                                          subtextUnderline: !activeLogoStyle.subtextUnderline,
                                        })
                                      }
                                      title="Underline"
                                      className={`w-7 h-6 rounded text-[11px] underline border cursor-pointer ${
                                        activeLogoStyle.subtextUnderline
                                          ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                          : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                                      }`}
                                    >
                                      U
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        patchLogoStyle({
                                          subtextUppercase: activeLogoStyle.subtextUppercase === false,
                                        })
                                      }
                                      title="Uppercase"
                                      className={`px-1.5 h-6 rounded text-[10px] font-bold border cursor-pointer ${
                                        activeLogoStyle.subtextUppercase !== false
                                          ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                          : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                                      }`}
                                    >
                                      AA
                                    </button>
                                  </div>
                                </div>
                                <input
                                  type="text"
                                  value={activeLogoStyle.subtitleTextOverride || ''}
                                  onChange={(e) =>
                                    patchLogoStyle({subtitleTextOverride: e.target.value})
                                  }
                                  placeholder={`Default: ${settings.websiteTagline} (or type custom subtext)`}
                                  className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                />
                                <div className="space-y-2">
                                  <FontPickerWithPreview
                                    value={activeLogoStyle.subtextFont || 'Plus Jakarta Sans'}
                                    onChange={(nextFont) => patchLogoStyle({subtextFont: nextFont})}
                                    bold={activeLogoStyle.subtextBold !== false}
                                    onToggleBold={(nextBold) => patchLogoStyle({subtextBold: nextBold})}
                                    italic={Boolean(activeLogoStyle.subtextItalic)}
                                    onToggleItalic={(nextItalic) => patchLogoStyle({subtextItalic: nextItalic})}
                                    previewColor={
                                      activeLogoStyle.subtextColor ||
                                      settings.theme?.headerAccentColor ||
                                      '#7A241D'
                                    }
                                    previewSizePx={activeLogoStyle.subtextSizePx ?? 12}
                                    defaultSampleText={
                                      activeLogoStyle.subtitleTextOverride || settings.websiteTagline || ''
                                    }
                                    compact
                                    ariaLabel="Logo subtext font family"
                                  />
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <label className="flex items-center justify-between gap-1 px-2 py-1 rounded border border-[#E4D9C8] bg-[#FAF7F2]">
                                    <span>Size</span>
                                    <input
                                      type="number"
                                      min={8}
                                      max={28}
                                      value={activeLogoStyle.subtextSizePx ?? 10}
                                      onChange={(e) =>
                                        patchLogoStyle({
                                          subtextSizePx: Math.max(
                                            8,
                                            Math.min(28, Number(e.target.value) || 10),
                                          ),
                                        })
                                      }
                                      className="w-12 text-right font-mono-tabular bg-transparent"
                                    />
                                    <span className="text-[10px] text-[#6B5E52]">px</span>
                                  </label>
                                  <div className="flex items-center justify-between gap-1 px-2 py-1 rounded border border-[#E4D9C8] bg-[#FAF7F2]">
                                    <span>Color</span>
                                    <div className="flex items-center gap-1">
                                      <input
                                        type="color"
                                        value={
                                          activeLogoStyle.subtextColor ||
                                          settings.theme?.headerAccentColor ||
                                          '#7A241D'
                                        }
                                        onChange={(e) =>
                                          patchLogoStyle({subtextColor: e.target.value})
                                        }
                                        className="w-6 h-5 cursor-pointer rounded"
                                      />
                                      {activeLogoStyle.subtextColor && (
                                        <button
                                          type="button"
                                          onClick={() => patchLogoStyle({subtextColor: ''})}
                                          className="text-[10px] text-[#7A241D] hover:underline cursor-pointer"
                                        >
                                          Auto
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="space-y-3 p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D9C8]">
                    <div>
                      <label className="block text-xs font-semibold text-[#4A3F35]">
                        Store Emblem Preset or Replace with Custom Image Logo
                      </label>
                      <p className="text-[11px] text-[#6B5E52] mt-0.5">
                        Upload any PNG/JPG/WebP/SVG logo image (or paste URL) and optionally switch
                        directly to Image Logo Only to replace logo text.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['lotus', 'Sacred Lotus'],
                          ['angel', 'Angel Logo'],
                          ['om', 'Om (ॐ)'],
                          ['cross', 'Cross'],
                          ['tarot', 'Tarot Arcana'],
                          ['custom', 'Custom Image Logo'],
                        ] as Array<[BrandLogoPreset, string]>
                      ).map(([presetKey, presetLabel]) => (
                        <button
                          key={presetKey}
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              homepage: {
                                ...settings.homepage,
                                brandLogoPreset: presetKey,
                                ...(presetKey !== 'custom' ? {brandLogoUrl: ''} : {}),
                              },
                            })
                          }
                          className={`px-2.5 py-1.5 rounded text-[11px] font-semibold border cursor-pointer ${
                            (settings.homepage.brandLogoPreset || 'lotus') === presetKey
                              ? 'bg-[#7A241D] text-white border-[#7A241D]'
                              : 'bg-white text-[#1F1A16] border-[#E4D9C8] hover:border-[#B58938]'
                          }`}
                        >
                          {presetLabel}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <label className="px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer">
                        {uploadingTarget === 'brand-logo'
                          ? 'Uploading...'
                          : 'Upload Logo Image (PNG/JPG/WebP)'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={(e) =>
                            handleCmsImageUpload('brand-logo', e, (url) =>
                              setSettings((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      homepage: {
                                        ...prev.homepage,
                                        brandLogoPreset: 'custom',
                                        brandLogoUrl: url,
                                      },
                                    }
                                  : prev,
                              ),
                            )
                          }
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            homepage: {
                              ...settings.homepage,
                              brandLogoStyle: {
                                ...DEFAULT_BRAND_LOGO_STYLE,
                                ...(settings.homepage.brandLogoStyle || {}),
                                displayMode:
                                  settings.homepage.brandLogoStyle?.displayMode === 'image_only'
                                    ? 'icon_with_text'
                                    : 'image_only',
                              },
                            },
                          })
                        }
                        className={`px-3 py-1.5 text-xs font-semibold border rounded cursor-pointer ${
                          settings.homepage.brandLogoStyle?.displayMode === 'image_only'
                            ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                            : 'bg-white text-[#1F1A16] border-[#CDBEAA] hover:border-[#7A241D]'
                        }`}
                      >
                        {settings.homepage.brandLogoStyle?.displayMode === 'image_only'
                          ? 'Text Hidden (Image Only Active)'
                          : 'Hide Text & Show Image Only'}
                      </button>
                      {settings.homepage.brandLogoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              homepage: {
                                ...settings.homepage,
                                brandLogoPreset: 'lotus',
                                brandLogoUrl: '',
                              },
                            })
                          }
                          className="px-3 py-1.5 text-xs font-semibold text-[#7A241D] border border-[#E4D9C8] rounded bg-white cursor-pointer"
                        >
                          Reset Default
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={settings.homepage.brandLogoUrl || ''}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          homepage: {
                            ...settings.homepage,
                            brandLogoPreset: e.target.value.trim()
                              ? 'custom'
                              : settings.homepage.brandLogoPreset || 'lotus',
                            brandLogoUrl: e.target.value,
                          },
                        })
                      }
                      placeholder="Paste custom logo image URL or /uploads/..."
                      className="w-full px-2.5 py-1.5 text-[11px] font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#F3ECE1]">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Festival Ambient Background Theme
                  </label>
                  <select
                    value={settings.homepage.festivalBackdrop?.mode || 'auto'}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        homepage: {
                          ...settings.homepage,
                          festivalBackdrop: {
                            ...(settings.homepage.festivalBackdrop || {mode: 'auto'}),
                            mode: e.target.value as FestivalThemeKey,
                          },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-semibold border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  >
                    <option value="auto">
                      Auto — Match Server Month (Dec: Snow/Ice, Oct-Nov: Diwali Diyas, etc.)
                    </option>
                    <option value="christmas">Christmas &amp; Winter — Falling Snow / Ice</option>
                    <option value="diwali">Diwali Deepotsav — Earthen Clay Diyas &amp; Lights</option>
                    <option value="holi">Holi &amp; Vasanta — Floating Gulal Petals</option>
                    <option value="navratri">Navratri — Marigold Temple Blooms</option>
                    <option value="shivaratri">Maha Shivaratri — Bilva &amp; Winter Mist</option>
                    <option value="summer">Summer Sanctum — Lotus Gold Petals</option>
                    <option value="off">Disabled (Plain Warm Parchment)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Optional Top Festival Greeting Override
                  </label>
                  <input
                    type="text"
                    value={settings.homepage.festivalBackdrop?.customMessage || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        homepage: {
                          ...settings.homepage,
                          festivalBackdrop: {
                            mode: settings.homepage.festivalBackdrop?.mode || 'auto',
                            customMessage: e.target.value,
                          },
                        },
                      })
                    }
                    placeholder="Leave blank to use automatic server-month festival title"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
              </div>
            </div>

            {/* 0A. Drag-and-Drop Homepage Section Builder + Theme Colors & Typography */}
            {(() => {
              const orderedSections = buildEffectiveHomepageSections(settings.homepage);
              const updateSectionsOrder = (nextSecs: HomepageSectionItem[]) => {
                setSettings({
                  ...settings,
                  homepage: {...settings.homepage, sectionOrder: nextSecs},
                });
              };
              const moveSection = (from: number, to: number) => {
                if (to < 0 || to >= orderedSections.length || from === to) return;
                const copy = [...orderedSections];
                const [moved] = copy.splice(from, 1);
                copy.splice(to, 0, moved);
                updateSectionsOrder(copy);
              };

              const activeTheme: ThemeTypographyAndColorConfig = {
                ...DEFAULT_THEME_CONFIG,
                ...(settings.theme || {}),
              };

              return (
                <>
                  <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                          Drag-and-Drop Homepage Layout, Categories, Banners &amp; Visual Sections
                        </h2>
                        <p className="text-xs text-[#6B5E52]">
                          Drag rows up or down (or use arrows) to reorder Homepage sections, toggle visibility, or insert new Categories, Full/Split Banners, and Visual Sections.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            const newSec: HomepageSectionItem = {
                              id: `sec-banner-${Date.now().toString(36)}`,
                              type: 'custom_banner',
                              title: 'Custom Promo Banner (Full)',
                              enabled: true,
                              bannerLayout: 'full',
                              banner: {
                                eyebrow: 'Special Sanctum Showcase',
                                title: 'Authentic Handcrafted Offerings',
                                subtitle: 'Certified purity delivered across India and worldwide.',
                                ctaLabel: 'Explore Collection',
                                targetCategory: 'All',
                                imageUrl: '/src/assets/images/banner_summer_sanctum_1796473100604.jpg',
                              },
                            };
                            updateSectionsOrder([...orderedSections, newSec]);
                            setExpandedBuilderSectionId(newSec.id);
                          }}
                          className="px-3 py-1.5 rounded bg-[#FAF7F2] border border-[#CDBEAA] font-semibold hover:border-[#7A241D] cursor-pointer"
                        >
                          + Add Custom Banner
                        </button>
                        <select
                          value=""
                          onChange={(e) => {
                            const n = Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
                            if (!n) return;
                            const sec = createElementorPresetSection(
                              n,
                              createDefaultElementorWidget,
                            );
                            const newSec: HomepageSectionItem = {
                              id: `sec-el-${Date.now().toString(36)}`,
                              type: 'elementor_section',
                              title: `Visual Section: ${sec.title}`,
                              enabled: true,
                              elementorSection: sec,
                            };
                            updateSectionsOrder([...orderedSections, newSec]);
                            setExpandedBuilderSectionId(newSec.id);
                          }}
                          className="px-3 py-1.5 rounded bg-[#7A241D] text-white font-semibold hover:bg-[#621B15] cursor-pointer"
                        >
                          <option value="">+ Add Visual Section (1–8)...</option>
                          {ELEMENTOR_SECTION_PRESETS_8.map((tpl) => (
                            <option key={tpl.sectionNumber} value={tpl.sectionNumber}>
                              + {tpl.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Quick Add Category Section directly from Homepage Builder */}
                    <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex flex-wrap items-end gap-2.5 text-xs">
                      <div className="flex-1 min-w-[180px]">
                        <label className="block font-semibold text-[#4A3F35] mb-1">
                          Quick Add New Category To Homepage
                        </label>
                        <input
                          type="text"
                          value={quickHomeCatName}
                          onChange={(e) => setQuickHomeCatName(e.target.value)}
                          placeholder="e.g. Tarot & Angel Healing"
                          className="w-full px-3 py-1.5 border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <div className="flex-1 min-w-[180px]">
                        <label className="block font-semibold text-[#4A3F35] mb-1">
                          Category Subtitle
                        </label>
                        <input
                          type="text"
                          value={quickHomeCatSub}
                          onChange={(e) => setQuickHomeCatSub(e.target.value)}
                          placeholder="Curated decks, crystals & sacred charms"
                          className="w-full px-3 py-1.5 border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!quickHomeCatName.trim()) return;
                          const res = await fetch('/api/admin/categories', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify({
                              name: quickHomeCatName.trim(),
                              slug: slugify(quickHomeCatName.trim()),
                              subtitle: quickHomeCatSub.trim() || `Curated ${quickHomeCatName.trim()}`,
                              imageUrl: '/src/assets/images/banner_summer_sanctum_1796473100604.jpg',
                              showOnHome: true,
                            }),
                          });
                          if (res.ok) {
                            setQuickHomeCatName('');
                            setQuickHomeCatSub('');
                            await fetchAdminData(token);
                            onCatalogUpdated();
                            setFeedbackMsg('Added new Category Section to Homepage builder!');
                          }
                        }}
                        className="px-4 py-2 rounded bg-[#1F1A16] text-white font-semibold cursor-pointer shrink-0"
                      >
                        + Add Category Section
                      </button>
                    </div>

                    <div className="space-y-2 text-xs">
                      {orderedSections.map((sec, idx) => {
                        const isExpanded = expandedBuilderSectionId === sec.id;
                        return (
                          <div
                            key={sec.id}
                            draggable
                            onDragStart={(e) => {
                              const tag = (e.target as HTMLElement | null)?.tagName;
                              if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
                                e.preventDefault();
                                return;
                              }
                              setDragHomeSectionIdx(idx);
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragHomeSectionIdx !== null) moveSection(dragHomeSectionIdx, idx);
                              setDragHomeSectionIdx(null);
                            }}
                            className="border border-[#E4D9C8] rounded-lg bg-[#FAF7F2] overflow-hidden"
                          >
                            <div className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <GripVertical className="w-4 h-4 text-[#6B5E52] cursor-grab shrink-0" />
                                <span className="px-2 py-0.5 rounded bg-white border border-[#E4D9C8] text-[10px] font-bold uppercase text-[#9A6F26] shrink-0">
                                  {sec.type.replace('_', ' ')}
                                </span>
                                <input
                                  value={sec.title}
                                  onChange={(e) => {
                                    const copy = [...orderedSections];
                                    copy[idx] = {...sec, title: e.target.value};
                                    updateSectionsOrder(copy);
                                  }}
                                  onMouseDown={(e) => e.stopPropagation()}
                                  placeholder="Section block reference name..."
                                  title="Edit block name for internal reference"
                                  aria-label="Homepage section reference name"
                                  className="px-2 py-1 border border-[#E4D9C8]/80 hover:border-[#CDBEAA] focus:border-[#7A241D] rounded bg-white/80 focus:bg-white font-semibold text-[#1F1A16] min-w-[200px]"
                                />
                              </div>

                              <div className="flex items-center gap-1.5">
                                {(sec.type === 'custom_banner' || sec.type === 'elementor_section') && (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedBuilderSectionId(isExpanded ? null : sec.id)}
                                    className="px-2.5 py-1 rounded bg-white border border-[#CDBEAA] font-semibold text-[#7A241D] cursor-pointer"
                                  >
                                    {isExpanded ? 'Hide Editor' : 'Edit Design'}
                                  </button>
                                )}
                                <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-[#E4D9C8] cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={sec.enabled !== false}
                                    onChange={(e) => {
                                      const copy = [...orderedSections];
                                      copy[idx] = {...sec, enabled: e.target.checked};
                                      updateSectionsOrder(copy);
                                    }}
                                    className="accent-[#7A241D]"
                                  />
                                  <span>Visible</span>
                                </label>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveSection(idx, idx - 1)}
                                  className="p-1.5 rounded bg-white border border-[#E4D9C8] disabled:opacity-40 cursor-pointer"
                                  aria-label="Move section up"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === orderedSections.length - 1}
                                  onClick={() => moveSection(idx, idx + 1)}
                                  className="p-1.5 rounded bg-white border border-[#E4D9C8] disabled:opacity-40 cursor-pointer"
                                  aria-label="Move section down"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                {(sec.type === 'custom_banner' || sec.type === 'elementor_section') && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSectionsOrder(orderedSections.filter((_, i) => i !== idx))
                                    }
                                    className="p-1.5 rounded bg-white border border-[#E4D9C8] text-[#7A241D] cursor-pointer"
                                    aria-label="Remove section"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {isExpanded && sec.type === 'custom_banner' && sec.banner && (
                              <div className="p-4 bg-white border-t border-[#E4D9C8] space-y-3">
                                <div className="flex items-center gap-3">
                                  <label className="font-semibold">Layout:</label>
                                  <select
                                    value={sec.bannerLayout || 'full'}
                                    onChange={(e) => {
                                      const layout = e.target.value as 'full' | 'split';
                                      const copy = [...orderedSections];
                                      copy[idx] = {
                                        ...sec,
                                        bannerLayout: layout,
                                        bannerRight:
                                          layout === 'split' && !sec.bannerRight
                                            ? {...sec.banner!, title: `${sec.banner!.title} · Right Banner`}
                                            : sec.bannerRight,
                                      };
                                      updateSectionsOrder(copy);
                                    }}
                                    className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                  >
                                    <option value="full">1 Whole-Width Banner</option>
                                    <option value="split">1/2 + 1/2 Split Banner Pair</option>
                                  </select>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {(sec.bannerLayout === 'split'
                                    ? (['banner', 'bannerRight'] as const)
                                    : (['banner'] as const)
                                  ).map((bKey) => {
                                    const blk = sec[bKey];
                                    if (!blk) return null;
                                    const patchBlk = (p: Partial<BannerBlock>) => {
                                      const copy = [...orderedSections];
                                      copy[idx] = {...sec, [bKey]: {...blk, ...p}};
                                      updateSectionsOrder(copy);
                                    };
                                    return (
                                      <div key={bKey} className="p-3 rounded border border-[#E4D9C8] bg-[#FAF7F2] space-y-2">
                                        <p className="font-semibold uppercase text-[10px] text-[#7A241D]">
                                          {bKey === 'bannerRight' ? 'Right Half Banner' : 'Primary Banner'}
                                        </p>
                                        <input value={blk.eyebrow} onChange={(e) => patchBlk({eyebrow: e.target.value})} placeholder="Eyebrow" className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white" />
                                        <input value={blk.title} onChange={(e) => patchBlk({title: e.target.value})} placeholder="Headline" className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white" />
                                        <input value={blk.subtitle} onChange={(e) => patchBlk({subtitle: e.target.value})} placeholder="Subtitle" className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white" />
                                        <div className="grid grid-cols-2 gap-2">
                                          <input value={blk.ctaLabel} onChange={(e) => patchBlk({ctaLabel: e.target.value})} placeholder="CTA Button Label" className="px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white" />
                                          <select value={blk.targetCategory} onChange={(e) => patchBlk({targetCategory: e.target.value})} className="px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white">
                                            <option value="All">All Offerings</option>
                                            {settings.homepage.categories.map((c) => (
                                              <option key={c.id} value={c.name}>{c.name}</option>
                                            ))}
                                          </select>
                                        </div>
                                        <div className="flex gap-2">
                                          <input value={blk.imageUrl} onChange={(e) => patchBlk({imageUrl: e.target.value})} placeholder="Image URL" className="flex-1 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white" />
                                          <label className="px-2.5 py-1.5 bg-white border border-[#CDBEAA] rounded font-semibold cursor-pointer">
                                            Img
                                            <input type="file" accept="image/*" onChange={(e) => handleCmsImageUpload(`${sec.id}-${bKey}`, e, (url) => patchBlk({imageUrl: url}))} className="sr-only" />
                                          </label>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {isExpanded && sec.type === 'elementor_section' && sec.elementorSection && (
                              <div className="p-4 bg-white border-t border-[#E4D9C8]">
                                <ElementorSectionsBuilder
                                  sections={[sec.elementorSection]}
                                  categories={settings.homepage.categories}
                                  uploadMedia={uploadServerImage}
                                  onChange={(updatedList) => {
                                    if (updatedList.length === 0) {
                                      updateSectionsOrder(orderedSections.filter((_, i) => i !== idx));
                                      return;
                                    }
                                    const copy = [...orderedSections];
                                    copy[idx] = {
                                      ...sec,
                                      title: `Visual Section: ${updatedList[0].title}`,
                                      elementorSection: updatedList[0],
                                    };
                                    updateSectionsOrder(copy);
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 200 Total E-Commerce Theme Shifts Studio (20 Industries x 10 Variants) */}
                  {(() => {
                    const activeShift = getEcommerceThemeShift(settings.storeThemePresetId);
                    const q = themeSearchQuery.trim().toLowerCase();
                    const filteredThemes = ECOMMERCE_THEME_SHIFTS_200.filter((t) => {
                      const matchesInd = themeIndustryFilter === 'all' || t.industry === themeIndustryFilter;
                      const matchesSearch =
                        !q ||
                        t.name.toLowerCase().includes(q) ||
                        t.industryLabel.toLowerCase().includes(q) ||
                        t.variantName.toLowerCase().includes(q) ||
                        t.sampleStoreName.toLowerCase().includes(q) ||
                        t.code.toLowerCase().includes(q);
                      return matchesInd && matchesSearch;
                    });

                    const applyThemeShift = (presetId: number, forceResetOverrides = false) => {
                      const preset = getEcommerceThemeShift(presetId);
                      const keepOverrides =
                        !forceResetOverrides && activeTheme.lockOverridesOnThemeShift !== false;
                      const existingLocked = Array.isArray(activeTheme.overriddenFields)
                        ? activeTheme.overriddenFields
                        : [];
                      const detectedCustomKeys = keepOverrides
                        ? THEME_COLOR_OVERRIDE_KEYS.filter(
                            (k) =>
                              existingLocked.includes(k) ||
                              isThemeFieldOverridden(activeTheme, k),
                          )
                        : [];

                      const mergedTheme: ThemeTypographyAndColorConfig = {
                        ...DEFAULT_THEME_CONFIG,
                        ...preset.theme,
                        lockOverridesOnThemeShift: activeTheme.lockOverridesOnThemeShift !== false,
                        overrideAllColors: keepOverrides ? Boolean(activeTheme.overrideAllColors) : false,
                        overriddenFields: keepOverrides ? Array.from(new Set(detectedCustomKeys)) : [],
                      };
                      if (keepOverrides) {
                        const keysToKeep = activeTheme.overrideAllColors
                          ? THEME_COLOR_OVERRIDE_KEYS
                          : detectedCustomKeys;
                        for (const k of keysToKeep) {
                          const key = k as keyof ThemeTypographyAndColorConfig;
                          const val = activeTheme[key];
                          if (typeof val === 'string' && val.trim()) {
                            (mergedTheme as unknown as Record<string, unknown>)[key] = val;
                          }
                        }
                      }
                      const nextSettings: StoreSettings = {
                        ...settings,
                        storeThemePresetId: preset.id,
                        headerPreset: preset.headerPreset,
                        menuStyleId: preset.menuStyleId,
                        sideMenuStyleId: preset.sideMenuStyleId,
                        theme: mergedTheme,
                        ...(forceResetOverrides
                          ? {
                              buttonColors: {
                                ...DEFAULT_BUTTON_COLORS_CONFIG,
                                customColorsEnabled: false,
                              },
                              productPageColors: {
                                ...DEFAULT_PRODUCT_PAGE_COLORS_CONFIG,
                                customColorsEnabled: false,
                              },
                            }
                          : {}),
                        ...(applyThemeIdentity
                          ? {
                              websiteName: preset.sampleStoreName,
                              websiteTagline: preset.sampleTagline,
                            }
                          : {}),
                        homepage: {
                          ...settings.homepage,
                          ...(applyThemeIdentity
                            ? {
                                brandLogoPreset: preset.brandLogoPreset,
                                topHeader: {
                                  ...DEFAULT_TOP_HEADER_CMS,
                                  ...(settings.homepage.topHeader || {}),
                                  announcementHighlight: preset.sampleAnnouncement,
                                },
                              }
                            : {}),
                          footer: {
                            ...DEFAULT_FOOTER_BUILDER,
                            ...(settings.homepage.footer || {}),
                            styleId: preset.footerStyleId,
                            ...(forceResetOverrides ? {customColorsEnabled: false} : {}),
                          },
                          googleReviews: {
                            enabled: settings.homepage.googleReviews?.enabled ?? true,
                            businessName:
                              settings.homepage.googleReviews?.businessName ||
                              settings.websiteName ||
                              'Store Reviews',
                            rating: settings.homepage.googleReviews?.rating ?? 4.9,
                            totalReviews: settings.homepage.googleReviews?.totalReviews ?? 120,
                            googleProfileUrl:
                              settings.homepage.googleReviews?.googleProfileUrl || '',
                            reviews: settings.homepage.googleReviews?.reviews || [],
                            ...(settings.homepage.googleReviews || {}),
                            styleId: preset.googleReviewStyleId,
                          },
                          testimonialConfig: {
                            ...(settings.homepage.testimonialConfig || {}),
                            styleId: preset.testimonialStyleId,
                          },
                        },
                      };
                      setSettings(nextSettings);
                      setFeedbackMsg(
                        forceResetOverrides
                          ? `Custom colors cleared — applied Theme Shift #${preset.id} (${preset.industryLabel} · ${preset.variantName}) colors cleanly.`
                          : `Applied Theme Shift #${preset.id} (${preset.industryLabel} · ${preset.variantName}). Custom colors remained protected!`,
                      );
                    };

                    const applyOffWhiteEmeraldGoldFullSite = () => {
                      const keys = Object.keys(OFFWHITE_EMERALD_GOLD_THEME_PRESET);
                      const existingLocked = Array.isArray(activeTheme.overriddenFields)
                        ? activeTheme.overriddenFields
                        : [];
                      setSettings({
                        ...settings,
                        theme: {
                          ...activeTheme,
                          ...OFFWHITE_EMERALD_GOLD_THEME_PRESET,
                          overriddenFields: Array.from(new Set([...existingLocked, ...keys])),
                        },
                        buttonColors: {...OFFWHITE_EMERALD_GOLD_BUTTON_COLORS},
                        productPageColors: {...OFFWHITE_EMERALD_GOLD_PDP_COLORS},
                        homepage: {
                          ...settings.homepage,
                          footer: {
                            ...DEFAULT_FOOTER_BUILDER,
                            ...(settings.homepage.footer || {}),
                            customColorsEnabled: true,
                            ...OFFWHITE_EMERALD_GOLD_FOOTER_COLORS,
                          },
                        },
                      });
                      setFeedbackMsg(
                        'Applied Off-White BG · Deep Emerald Green Text · Soft Gold Buttons across Header, Footer, Categories, Buttons & Product Pages. Click Save Theme Shift to publish.',
                      );
                    };

                    return (
                      <div
                        id="theme-shifts-200-studio"
                        className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
                          <div>
                            <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                              200 E-Commerce Industry Theme Shifts (T-Shirt, Mechanical, Doctor &amp; More)
                            </h2>
                            <p className="text-xs text-[#6B5E52]">
                              1-Click store transformation across 20 industries × 10 design shifts. Custom colors are preserved when switching themes until reset.
                              Active Shift:{' '}
                              <strong className="text-[#7A241D]">{activeShift.name}</strong>
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveTab('front_page_theme')}
                              className="px-3 py-1.5 rounded-lg bg-[#111111] text-white border border-[#111111] font-semibold cursor-pointer"
                            >
                              Open 500 Front Page Themes + 9 Demo Previews →
                            </button>
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] cursor-pointer text-[11px] font-medium">
                              <input
                                type="checkbox"
                                checked={applyThemeIdentity}
                                onChange={(e) => setApplyThemeIdentity(e.target.checked)}
                                className="accent-[#7A241D]"
                              />
                              <span>Also switch Store Name &amp; Tagline to industry sample</span>
                            </label>
                            <button
                              type="button"
                              onClick={applyOffWhiteEmeraldGoldFullSite}
                              className="px-3 py-1.5 rounded-lg bg-[#DFC178] text-[#063B2B] border border-[#C8A85C] font-semibold cursor-pointer"
                            >
                              Off-White · Deep Emerald · Soft Gold Theme
                            </button>
                            <button
                              type="button"
                              onClick={() => applyThemeShift(Number(settings.storeThemePresetId || 191), true)}
                              className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] text-[#7A241D] border border-[#E4D9C8] hover:border-[#7A241D] font-semibold cursor-pointer"
                            >
                              Reset Custom Colors (Take Theme)
                            </button>
                            <button
                              type="button"
                              disabled={savingSettings}
                              onClick={() => handleSaveSettings(settings)}
                              className="px-4 py-1.5 rounded-lg bg-[#7A241D] text-white font-semibold cursor-pointer"
                            >
                              {savingSettings ? 'Saving...' : 'Save Theme Shift'}
                            </button>
                          </div>
                        </div>

                        {/* Search & Industry Chips */}
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={themeSearchQuery}
                              onChange={(e) => setThemeSearchQuery(e.target.value)}
                              placeholder="Search 200 themes (e.g. T-Shirt, Mechanical, Doctor, Pharmacy, Coffee, Dark Pro)..."
                              className="flex-1 min-w-[240px] px-3 py-2 border border-[#E4D9C8] rounded-lg bg-[#FAF7F2] text-xs"
                            />
                            <span className="text-[11px] text-[#6B5E52] font-semibold">
                              Showing {filteredThemes.length} / 200 themes
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto py-0.5">
                            <button
                              type="button"
                              onClick={() => setThemeIndustryFilter('all')}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                                themeIndustryFilter === 'all'
                                  ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                  : 'bg-[#FAF7F2] text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                              }`}
                            >
                              All 200 Themes
                            </button>
                            {THEME_INDUSTRY_FILTERS.map((ind) => (
                              <button
                                key={ind.key}
                                type="button"
                                onClick={() => setThemeIndustryFilter(ind.key)}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                                  themeIndustryFilter === ind.key
                                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                    : 'bg-[#FAF7F2] text-[#4A3F35] border-[#E4D9C8] hover:border-[#7A241D]'
                                }`}
                              >
                                {ind.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-h-[420px] overflow-y-auto pr-1">
                          {filteredThemes.map((preset) => {
                            const isActive = Number(settings.storeThemePresetId || 191) === preset.id;
                            return (
                              <div
                                key={preset.id}
                                className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                                  isActive
                                    ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 bg-[#FFFDF8]'
                                    : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#B58938]'
                                }`}
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-[#E4D9C8] text-[#4A3F35]">
                                      {preset.code}
                                    </span>
                                    {isActive && (
                                      <span className="px-1.5 py-0.5 rounded bg-[#7A241D] text-white text-[10px] font-bold">
                                        Active
                                      </span>
                                    )}
                                  </div>
                                  <p className="font-semibold text-[#1F1A16] leading-snug">
                                    {preset.industryLabel}
                                  </p>
                                  <p className="text-[11px] font-medium text-[#7A241D]">
                                    {preset.variantName}
                                  </p>
                                  <p className="text-[10px] text-[#6B5E52] truncate">
                                    Sample: {preset.sampleStoreName}
                                  </p>
                                  {/* Palette & Font Preview Strip */}
                                  <div className="flex items-center gap-1 pt-1">
                                    <span
                                      className="w-5 h-5 rounded border border-black/15"
                                      style={{backgroundColor: preset.theme.pageBgColor}}
                                      title="Page BG"
                                    />
                                    <span
                                      className="w-5 h-5 rounded border border-black/15"
                                      style={{backgroundColor: preset.theme.headerBgColor}}
                                      title="Header BG"
                                    />
                                    <span
                                      className="w-5 h-5 rounded border border-black/15"
                                      style={{backgroundColor: preset.theme.primaryAccentColor}}
                                      title="Primary Accent"
                                    />
                                    <span
                                      className="w-5 h-5 rounded border border-black/15"
                                      style={{backgroundColor: preset.theme.footerBgColor}}
                                      title="Footer BG"
                                    />
                                    <span className="ml-auto text-[10px] text-[#6B5E52] truncate max-w-[90px]">
                                      {preset.theme.h1Font}
                                    </span>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => applyThemeShift(preset.id)}
                                  className={`w-full py-1.5 rounded font-semibold cursor-pointer ${
                                    isActive
                                      ? 'bg-[#7A241D] text-white'
                                      : 'bg-white border border-[#CDBEAA] text-[#1F1A16] hover:border-[#7A241D]'
                                  }`}
                                >
                                  {isActive ? 'Selected Theme Shift' : 'Apply Theme Shift'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Link card to Dedicated Color & Size Studio Tab */}
                  <div className="p-5 rounded-xl border border-[#DFC99B] bg-[#FFFDF8] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                        Separate Colors, Hyperlinks, Cart Colors, Logo Colors &amp; Font Size Studio
                      </h3>
                      <p className="text-xs text-[#6B5E52]">
                        All custom colors, Cart drawer palette, Logo framing, Product Description colors, Category colors, and H1/H2/Paragraph pixel sizes are saved in database and protected from theme or GitHub resets.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => jumpToColorSection('header_footer')}
                      className="px-4 py-2 rounded-lg bg-[#7A241D] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Open Color &amp; Size Studio →
                    </button>
                  </div>
                </>
              );
            })()}

            {/* 0B. Storefront Pages Countdown Timer (Home Hero, Category, Product, Cart & Info Pages) */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                    Storefront &amp; Pages Countdown Timer
                  </h2>
                  <p className="text-xs text-[#6B5E52]">
                    Switch a live countdown offer bar ON or OFF across Home, Categories, Products,
                    Cart &amp; Checkout, Track Order, About Us, Contact Us, and Policies pages.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => jumpToColorSection('buttons_countdown')}
                    className="px-2.5 py-1 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer whitespace-nowrap"
                  >
                    Change Countdown Color →
                  </button>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#7A241D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.homepage.pageCountdown?.enabled)}
                      onChange={(e) => {
                        const curr = settings.homepage.pageCountdown || {
                          enabled: true,
                          label: 'Sacred Sanctum & Free 5 Mukhi Prepaid Gift Offer Ends In',
                          endsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
                          pages: ['home', 'category', 'product', 'cart', 'track', 'about', 'contact', 'policies'] as CountdownPageKey[],
                        };
                        setSettings({
                          ...settings,
                          homepage: {
                            ...settings.homepage,
                            pageCountdown: {
                              ...curr,
                              enabled: e.target.checked,
                              endsAt:
                                e.target.checked && !curr.endsAt
                                  ? new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
                                  : curr.endsAt,
                            },
                          },
                        });
                      }}
                      className="accent-[#7A241D]"
                    />
                    <span>
                      Page Countdowns ({settings.homepage.pageCountdown?.enabled ? 'ON' : 'OFF'})
                    </span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Countdown Offer Label
                  </label>
                  <input
                    type="text"
                    value={settings.homepage.pageCountdown?.label || ''}
                    onChange={(e) => {
                      const curr = settings.homepage.pageCountdown || {
                        enabled: true,
                        label: '',
                        endsAt: '',
                        pages: ['home', 'category', 'product', 'cart', 'track', 'about', 'contact', 'policies'] as CountdownPageKey[],
                      };
                      setSettings({
                        ...settings,
                        homepage: {
                          ...settings.homepage,
                          pageCountdown: {...curr, label: e.target.value},
                        },
                      });
                    }}
                    placeholder="Sacred Sanctum & Prepaid Gift Offer Ends In"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Ends At (Date &amp; Time)
                  </label>
                  <input
                    type="datetime-local"
                    value={toDatetimeLocalValue(settings.homepage.pageCountdown?.endsAt)}
                    onChange={(e) => {
                      const curr = settings.homepage.pageCountdown || {
                        enabled: true,
                        label: 'Sacred Sanctum Offer Ends In',
                        endsAt: '',
                        pages: ['home', 'category', 'product', 'cart', 'track', 'about', 'contact', 'policies'] as CountdownPageKey[],
                      };
                      setSettings({
                        ...settings,
                        homepage: {
                          ...settings.homepage,
                          pageCountdown: {
                            ...curr,
                            endsAt: e.target.value ? new Date(e.target.value).toISOString() : '',
                          },
                        },
                      });
                    }}
                    className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
              </div>

              <div>
                <p className="block text-xs font-semibold text-[#4A3F35] mb-2">
                  Show Countdown Banner On Pages
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['home', 'Home Hero'],
                      ['category', 'Category Pages'],
                      ['product', 'Product Pages'],
                      ['cart', 'Cart & Checkout'],
                      ['track', 'Track Order'],
                      ['about', 'About Us'],
                      ['contact', 'Contact Us'],
                      ['policies', 'Policies & Terms'],
                    ] as Array<[CountdownPageKey, string]>
                  ).map(([pageKey, pageLabel]) => {
                    const activePages = settings.homepage.pageCountdown?.pages || [
                      'home',
                      'category',
                      'product',
                      'cart',
                      'track',
                      'about',
                      'contact',
                      'policies',
                    ];
                    const checked = activePages.includes(pageKey);
                    return (
                      <label
                        key={pageKey}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border cursor-pointer ${
                          checked
                            ? 'bg-[#FFF8EC] border-[#DFC48C] text-[#7A241D] font-semibold'
                            : 'bg-[#FAF7F2] border-[#E4D9C8] text-[#6B5E52]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const nextPages = e.target.checked
                              ? Array.from(new Set([...activePages, pageKey]))
                              : activePages.filter((p) => p !== pageKey);
                            const curr = settings.homepage.pageCountdown || {
                              enabled: true,
                              label: 'Sacred Sanctum Offer Ends In',
                              endsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
                              pages: activePages,
                            };
                            setSettings({
                              ...settings,
                              homepage: {
                                ...settings.homepage,
                                pageCountdown: {...curr, pages: nextPages},
                              },
                            });
                          }}
                          className="accent-[#7A241D]"
                        />
                        <span>{pageLabel}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 0C. Storefront Page Left/Right Whitespace & Banner Width Rules */}
            {(() => {
              const spacingCfg: LayoutSpacingConfig = {
                ...DEFAULT_LAYOUT_SPACING,
                ...(settings.homepage.layoutSpacing || {}),
              };
              const patchSpacing = (patch: Partial<LayoutSpacingConfig>) =>
                setSettings({
                  ...settings,
                  homepage: {
                    ...settings.homepage,
                    layoutSpacing: {
                      ...spacingCfg,
                      ...patch,
                    },
                  },
                });

              return (
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-3">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                        Page Left/Right Whitespace &amp; Banner Full-Screen Width Controls
                      </h2>
                      <p className="text-xs text-[#6B5E52]">
                        Keep clean left and right whitespace across all storefront pages, categories,
                        and product grids while letting banners run Full-Screen edge-to-edge or with
                        custom px left/right space.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => patchSpacing(DEFAULT_LAYOUT_SPACING)}
                      className="px-3 py-1.5 rounded text-xs font-semibold border border-[#CDBEAA] bg-[#FAF7F2] hover:bg-[#F3ECE1] cursor-pointer"
                    >
                      Reset Default Spacing
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    {/* Global Page / Category Products Side Space */}
                    <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#7A241D]">
                          Pages &amp; Category Products Side Space
                        </span>
                        <span className="font-mono-tabular font-bold text-[#1F1A16]">
                          {spacingCfg.pageSidePaddingPx}px
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6B5E52]">
                        Applies clean left &amp; right whitespace to Home shelves, Category pages, Product
                        details, Cart, About, Policies &amp; CMS pages.
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={8}
                          max={120}
                          value={spacingCfg.pageSidePaddingPx}
                          onChange={(e) =>
                            patchSpacing({pageSidePaddingPx: Number(e.target.value) || 15})
                          }
                          className="flex-1 accent-[#7A241D] cursor-pointer"
                        />
                        <input
                          type="number"
                          min={8}
                          max={140}
                          value={spacingCfg.pageSidePaddingPx}
                          onChange={(e) =>
                            patchSpacing({
                              pageSidePaddingPx: Math.max(
                                8,
                                Math.min(140, Number(e.target.value) || 15),
                              ),
                            })
                          }
                          className="w-16 px-2 py-1 border border-[#E4D9C8] rounded bg-white text-right font-mono-tabular"
                        />
                      </div>
                    </div>

                    {/* First Hero Banner Width Mode */}
                    <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5">
                      <span className="block font-semibold text-[#7A241D]">
                        First Hero Banner / Slider Width
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => patchSpacing({heroBannerWidthMode: 'full'})}
                          className={`px-2.5 py-1.5 rounded text-[11px] font-semibold border cursor-pointer ${
                            spacingCfg.heroBannerWidthMode === 'full'
                              ? 'bg-[#7A241D] text-white border-[#7A241D]'
                              : 'bg-white text-[#1F1A16] border-[#E4D9C8]'
                          }`}
                        >
                          Full-Screen (0px)
                        </button>
                        <button
                          type="button"
                          onClick={() => patchSpacing({heroBannerWidthMode: 'custom'})}
                          className={`px-2.5 py-1.5 rounded text-[11px] font-semibold border cursor-pointer ${
                            spacingCfg.heroBannerWidthMode !== 'full'
                              ? 'bg-[#7A241D] text-white border-[#7A241D]'
                              : 'bg-white text-[#1F1A16] border-[#E4D9C8]'
                          }`}
                        >
                          Custom Side px
                        </button>
                      </div>
                      {spacingCfg.heroBannerWidthMode !== 'full' && (
                        <div className="flex items-center gap-2 pt-1">
                          <span className="text-[11px] text-[#6B5E52] shrink-0">Left/Right:</span>
                          <input
                            type="range"
                            min={0}
                            max={180}
                            value={spacingCfg.heroBannerSidePaddingPx}
                            onChange={(e) =>
                              patchSpacing({
                                heroBannerSidePaddingPx: Number(e.target.value) || 0,
                              })
                            }
                            className="flex-1 accent-[#7A241D] cursor-pointer"
                          />
                          <input
                            type="number"
                            min={0}
                            max={200}
                            value={spacingCfg.heroBannerSidePaddingPx}
                            onChange={(e) =>
                              patchSpacing({
                                heroBannerSidePaddingPx: Math.max(
                                  0,
                                  Math.min(200, Number(e.target.value) || 0),
                                ),
                              })
                            }
                            className="w-16 px-2 py-1 border border-[#E4D9C8] rounded bg-white text-right font-mono-tabular"
                          />
                        </div>
                      )}
                    </div>

                    {/* Category & Section Banners Width Mode */}
                    <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5">
                      <span className="block font-semibold text-[#7A241D]">
                        Category &amp; Section Banners Width
                      </span>
                      <select
                        value={spacingCfg.sectionBannersWidthMode}
                        onChange={(e) =>
                          patchSpacing({
                            sectionBannersWidthMode: e.target.value as
                              | 'match_page'
                              | 'full'
                              | 'custom',
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] rounded bg-white"
                      >
                        <option value="match_page">Match Page Whitespace</option>
                        <option value="full">Full-Screen Edge-to-Edge (0px)</option>
                        <option value="custom">Custom Left/Right Space (px)</option>
                      </select>
                      {spacingCfg.sectionBannersWidthMode === 'custom' && (
                        <div className="flex items-center gap-2 pt-1">
                          <span className="text-[11px] text-[#6B5E52] shrink-0">Left/Right:</span>
                          <input
                            type="range"
                            min={0}
                            max={180}
                            value={spacingCfg.sectionBannersSidePaddingPx}
                            onChange={(e) =>
                              patchSpacing({
                                sectionBannersSidePaddingPx: Number(e.target.value) || 0,
                              })
                            }
                            className="flex-1 accent-[#7A241D] cursor-pointer"
                          />
                          <input
                            type="number"
                            min={0}
                            max={200}
                            value={spacingCfg.sectionBannersSidePaddingPx}
                            onChange={(e) =>
                              patchSpacing({
                                sectionBannersSidePaddingPx: Math.max(
                                  0,
                                  Math.min(200, Number(e.target.value) || 0),
                                ),
                              })
                            }
                            className="w-16 px-2 py-1 border border-[#E4D9C8] rounded bg-white text-right font-mono-tabular"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 1. First Homepage Hero Banner & Multi-Slide Carousel CMS (Image OR Video) */}
            {(() => {
              const sb = settings.homepage.summerBanner;
              const isSliderOn = Boolean(sb.sliderEnabled);
              const existingSlides: SummerBannerSlide[] =
                Array.isArray(sb.slides) && sb.slides.length > 0
                  ? sb.slides
                  : [
                      {
                        id: 'hero-slide-1',
                        eyebrow: sb.eyebrow,
                        title: sb.title,
                        subtitle: sb.subtitle,
                        ctaLabel: sb.ctaLabel,
                        targetCategory: sb.targetCategory,
                        mediaType: sb.mediaType || 'image',
                        imageUrl: sb.imageUrl,
                        videoUrl: sb.videoUrl || '',
                      },
                    ];

              const safeSlideIdx =
                activeHeroSlideIdx >= existingSlides.length ? 0 : activeHeroSlideIdx;
              const editedSlide = existingSlides[safeSlideIdx];

              const updateSlides = (nextSlides: SummerBannerSlide[]) => {
                const first = nextSlides[0];
                setSettings({
                  ...settings,
                  homepage: {
                    ...settings.homepage,
                    summerBanner: {
                      ...sb,
                      slides: nextSlides,
                      ...(first
                        ? {
                            eyebrow: first.eyebrow,
                            title: first.title,
                            subtitle: first.subtitle,
                            ctaLabel: first.ctaLabel,
                            targetCategory: first.targetCategory,
                            mediaType: first.mediaType,
                            imageUrl: first.imageUrl,
                            videoUrl: first.videoUrl,
                          }
                        : {}),
                    },
                  },
                });
              };

              const patchEditedSlide = (patch: Partial<SummerBannerSlide>) => {
                if (!isSliderOn) {
                  setSettings({
                    ...settings,
                    homepage: {
                      ...settings.homepage,
                      summerBanner: {
                        ...sb,
                        ...patch,
                      },
                    },
                  });
                  return;
                }
                const next = existingSlides.map((s, idx) =>
                  idx === safeSlideIdx ? {...s, ...patch} : s,
                );
                updateSlides(next);
              };

              const currentSlideView = isSliderOn
                ? editedSlide
                : {
                    id: 'hero-single',
                    eyebrow: sb.eyebrow,
                    title: sb.title,
                    subtitle: sb.subtitle,
                    ctaLabel: sb.ctaLabel,
                    targetCategory: sb.targetCategory,
                    mediaType: sb.mediaType || 'image',
                    imageUrl: sb.imageUrl,
                    videoUrl: sb.videoUrl || '',
                  };

              return (
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                        First Homepage Hero Banner / Slider (Image or Video)
                      </h2>
                      <p className="text-xs text-[#6B5E52]">
                        Run a single statement banner or switch on Multi-Slide Hero Carousel with
                        per-slide photos/videos and Full-Screen or Custom px side width.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => jumpToColorSection('home_colors')}
                        className="px-2.5 py-1 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer whitespace-nowrap"
                      >
                        Change Hero Banner Color →
                      </button>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#7A241D] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSliderOn}
                          onChange={(e) => {
                            const enabling = e.target.checked;
                            if (enabling && (!sb.slides || sb.slides.length === 0)) {
                              setSettings({
                                ...settings,
                                homepage: {
                                  ...settings.homepage,
                                  summerBanner: {
                                    ...sb,
                                    sliderEnabled: true,
                                    sliderAutoplaySeconds: sb.sliderAutoplaySeconds ?? 5,
                                    slides: [
                                      {
                                        id: 'hero-slide-1',
                                        eyebrow: sb.eyebrow,
                                        title: sb.title,
                                        subtitle: sb.subtitle,
                                        ctaLabel: sb.ctaLabel,
                                        targetCategory: sb.targetCategory,
                                        mediaType: sb.mediaType || 'image',
                                        imageUrl: sb.imageUrl,
                                        videoUrl: sb.videoUrl || '',
                                      },
                                      {
                                        id: 'hero-slide-2',
                                        eyebrow: 'Kumbakonam Artisans',
                                        title: 'Hand-Cast Chola Brass & Consecrated Rudraksha',
                                        subtitle:
                                          'Authentic lab-tested Himalayan Rudraksha and temple-grade Panchaloha idols crafted for lifelong worship.',
                                        ctaLabel: 'Browse Catalog',
                                        targetCategory: 'Brass Idols',
                                        mediaType: 'image',
                                        imageUrl:
                                          '/src/assets/images/banner_temple_brass_1796473734125.jpg',
                                        videoUrl: '',
                                      },
                                    ],
                                  },
                                },
                              });
                              setActiveHeroSlideIdx(0);
                            } else {
                              setSettings({
                                ...settings,
                                homepage: {
                                  ...settings.homepage,
                                  summerBanner: {
                                    ...sb,
                                    sliderEnabled: enabling,
                                  },
                                },
                              });
                            }
                          }}
                          className="accent-[#7A241D]"
                        />
                        <span>Enable Multi-Slide Hero Slider ({isSliderOn ? 'ON' : 'OFF'})</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1A16] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sb.enabled}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              homepage: {
                                ...settings.homepage,
                                summerBanner: {
                                  ...sb,
                                  enabled: e.target.checked,
                                },
                              },
                            })
                          }
                          className="accent-[#7A241D]"
                        />
                        <span>Display on Homepage</span>
                      </label>
                    </div>
                  </div>

                  {/* Hero Slider Slides Bar & Width Override */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] text-xs">
                    {isSliderOn ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#4A3F35]">Slides:</span>
                        {existingSlides.map((sl, idx) => (
                          <button
                            key={sl.id || idx}
                            type="button"
                            onClick={() => setActiveHeroSlideIdx(idx)}
                            className={`px-2.5 py-1 rounded font-semibold border cursor-pointer ${
                              safeSlideIdx === idx
                                ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                : 'bg-white text-[#1F1A16] border-[#E4D9C8]'
                            }`}
                          >
                            Slide {idx + 1}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const newSlide: SummerBannerSlide = {
                              id: `hero-slide-${Date.now()}`,
                              eyebrow: 'New Sacred Highlight',
                              title: `Featured Sanctum Offer #${existingSlides.length + 1}`,
                              subtitle:
                                'Handcrafted temple relics and lab-certified Rudraksha with tracked courier dispatch.',
                              ctaLabel: 'Explore Collection',
                              targetCategory: 'All',
                              mediaType: 'image',
                              imageUrl: sb.imageUrl,
                              videoUrl: '',
                            };
                            const next = [...existingSlides, newSlide];
                            updateSlides(next);
                            setActiveHeroSlideIdx(next.length - 1);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#FFF8EC] text-[#7A241D] border border-[#DFC48C] font-semibold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Slide</span>
                        </button>
                        {existingSlides.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = existingSlides.filter((_, idx) => idx !== safeSlideIdx);
                              updateSlides(next);
                              setActiveHeroSlideIdx(Math.max(0, safeSlideIdx - 1));
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white text-[#7A241D] border border-[#E4D9C8] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Slide</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-[#6B5E52]">
                        Single Hero Banner mode active. Toggle &ldquo;Enable Multi-Slide Hero Slider&rdquo; to add multiple slides.
                      </span>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      {isSliderOn && (
                        <label className="inline-flex items-center gap-1.5">
                          <span className="font-semibold text-[#4A3F35]">Autoplay (sec):</span>
                          <input
                            type="number"
                            min={0}
                            max={30}
                            value={sb.sliderAutoplaySeconds ?? 5}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                homepage: {
                                  ...settings.homepage,
                                  summerBanner: {
                                    ...sb,
                                    sliderAutoplaySeconds: Math.max(
                                      0,
                                      Math.min(30, Number(e.target.value) || 0),
                                    ),
                                  },
                                },
                              })
                            }
                            className="w-14 px-2 py-1 border border-[#E4D9C8] rounded bg-white text-right font-mono-tabular"
                          />
                        </label>
                      )}
                      <label className="inline-flex items-center gap-1.5">
                        <span className="font-semibold text-[#4A3F35]">Banner Width:</span>
                        <select
                          value={sb.widthMode || 'inherit'}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              homepage: {
                                ...settings.homepage,
                                summerBanner: {
                                  ...sb,
                                  widthMode: e.target.value as BannerWidthMode,
                                },
                              },
                            })
                          }
                          className="px-2 py-1 border border-[#E4D9C8] rounded bg-white font-semibold"
                        >
                          <option value="inherit">Use Global Hero Setting</option>
                          <option value="full">Full-Screen (0px)</option>
                          <option value="custom">Custom Side px</option>
                        </select>
                      </label>
                      {sb.widthMode === 'custom' && (
                        <label className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={200}
                            value={sb.sidePaddingPx ?? 24}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                homepage: {
                                  ...settings.homepage,
                                  summerBanner: {
                                    ...sb,
                                    sidePaddingPx: Math.max(
                                      0,
                                      Math.min(200, Number(e.target.value) || 0),
                                    ),
                                  },
                                },
                              })
                            }
                            className="w-16 px-2 py-1 border border-[#E4D9C8] rounded bg-white text-right font-mono-tabular"
                          />
                          <span>px</span>
                        </label>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-7 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                            {isSliderOn ? `Slide ${safeSlideIdx + 1} Eyebrow Tag` : 'Eyebrow Tag'}
                          </label>
                          <input
                            type="text"
                            value={currentSlideView.eyebrow}
                            onChange={(e) => patchEditedSlide({eyebrow: e.target.value})}
                            className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                            CTA Target Category
                          </label>
                          <select
                            value={currentSlideView.targetCategory}
                            onChange={(e) => patchEditedSlide({targetCategory: e.target.value})}
                            className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          >
                            <option value="All">All Offerings</option>
                            {settings.homepage.categories.map((cat) => (
                              <option key={cat.id} value={cat.name}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                          {isSliderOn ? `Slide ${safeSlideIdx + 1} Headline` : 'Hero Banner Headline'}
                        </label>
                        <input
                          type="text"
                          value={currentSlideView.title}
                          onChange={(e) => patchEditedSlide({title: e.target.value})}
                          className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                          Subtitle Copy
                        </label>
                        <textarea
                          rows={2}
                          value={currentSlideView.subtitle}
                          onChange={(e) => patchEditedSlide({subtitle: e.target.value})}
                          className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                          Button Label
                        </label>
                        <input
                          type="text"
                          value={currentSlideView.ctaLabel}
                          onChange={(e) => patchEditedSlide({ctaLabel: e.target.value})}
                          className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                    </div>

                    <div className="lg:col-span-5 space-y-3">
                      <div className="aspect-[16/9] rounded-lg overflow-hidden border border-[#E4D9C8] bg-[#F3ECE1]">
                        <BannerMedia
                          mediaType={currentSlideView.mediaType}
                          imageUrl={currentSlideView.imageUrl}
                          videoUrl={currentSlideView.videoUrl}
                          alt="Hero Slide Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => patchEditedSlide({mediaType: 'image'})}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                            (currentSlideView.mediaType || 'image') === 'image'
                              ? 'bg-[#7A241D] text-white border-[#7A241D]'
                              : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                          }`}
                        >
                          Photo Mode
                        </button>
                        <button
                          type="button"
                          onClick={() => patchEditedSlide({mediaType: 'video'})}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                            currentSlideView.mediaType === 'video'
                              ? 'bg-[#7A241D] text-white border-[#7A241D]'
                              : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                          }`}
                        >
                          Video Mode
                        </button>
                      </div>
                      <label className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#1F1A16] bg-[#F3ECE1] hover:bg-[#EAE0CF] border border-[#CDBEAA] rounded cursor-pointer">
                        <UploadCloud className="w-4 h-4 text-[#7A241D]" />
                        <span>
                          {uploadingTarget === 'summer'
                            ? 'Uploading...'
                            : `Upload ${isSliderOn ? `Slide ${safeSlideIdx + 1}` : 'Banner'} Photo OR Video (MP4/WebM)`}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                          onChange={(e) =>
                            handleCmsMediaUpload('summer', e, (url, mediaType) =>
                              setSettings((prev) => {
                                if (!prev) return prev;
                                const currSb = prev.homepage.summerBanner;
                                if (currSb.sliderEnabled && Array.isArray(currSb.slides) && currSb.slides.length > 0) {
                                  const idxToPatch =
                                    activeHeroSlideIdx >= currSb.slides.length ? 0 : activeHeroSlideIdx;
                                  const nextSlides = currSb.slides.map((sl, idx) =>
                                    idx === idxToPatch
                                      ? {
                                          ...sl,
                                          mediaType,
                                          ...(mediaType === 'video' ? {videoUrl: url} : {imageUrl: url}),
                                        }
                                      : sl,
                                  );
                                  const first = nextSlides[0];
                                  return {
                                    ...prev,
                                    homepage: {
                                      ...prev.homepage,
                                      summerBanner: {
                                        ...currSb,
                                        slides: nextSlides,
                                        ...(first
                                          ? {
                                              mediaType: first.mediaType,
                                              imageUrl: first.imageUrl,
                                              videoUrl: first.videoUrl,
                                            }
                                          : {}),
                                      },
                                    },
                                  };
                                }
                                return {
                                  ...prev,
                                  homepage: {
                                    ...prev.homepage,
                                    summerBanner: {
                                      ...currSb,
                                      mediaType,
                                      ...(mediaType === 'video' ? {videoUrl: url} : {imageUrl: url}),
                                    },
                                  },
                                };
                              }),
                            )
                          }
                          className="sr-only"
                        />
                      </label>
                      <input
                        type="text"
                        value={
                          currentSlideView.mediaType === 'video'
                            ? currentSlideView.videoUrl || ''
                            : currentSlideView.imageUrl
                        }
                        placeholder={
                          currentSlideView.mediaType === 'video'
                            ? '/uploads/banner.mp4 or https://...'
                            : '/uploads/banner.jpg'
                        }
                        onChange={(e) =>
                          patchEditedSlide(
                            currentSlideView.mediaType === 'video'
                              ? {videoUrl: e.target.value}
                              : {imageUrl: e.target.value},
                          )
                        }
                        className="w-full px-2.5 py-1.5 text-[11px] font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 1B. All Offerings Section: Multi-Layout Rows (1/1, 1/2, 1/3, 1/4, Custom) */}
            {(() => {
              const allRows = getEffectiveAllOfferingsRows(settings.homepage);
              const commitAllRows = (nextRows: CategoryBannerRow[]) => {
                const firstRow = nextRows[0];
                setSettings({
                  ...settings,
                  homepage: {
                    ...settings.homepage,
                    allSplitRows: nextRows,
                    allSplitLeftBanner:
                      firstRow?.banners[0] || settings.homepage.allSplitLeftBanner,
                    allSplitRightBanner:
                      firstRow?.banners[1] || settings.homepage.allSplitRightBanner,
                  },
                });
              };
              const makeDefaultOfferBanner = (index: number): BannerBlock => ({
                eyebrow: 'Curated Sanctum Showcase',
                title: `All Offerings Spotlight ${index}`,
                subtitle: 'Authentic lab-certified creations with insured express delivery.',
                ctaLabel: 'Explore Collection',
                targetCategory: 'All',
                mediaType: 'image',
                imageUrl:
                  settings.homepage.allSplitLeftBanner?.imageUrl ||
                  '/src/assets/images/banner_summer_sanctum_1796473100604.jpg',
              });
              const addAllOfferRow = (layout: CategoryBannerLayout) => {
                const count =
                  layout === '1/1'
                    ? 1
                    : layout === '1/2'
                      ? 2
                      : layout === '1/3'
                        ? 3
                        : layout === '1/4'
                          ? 4
                          : 5;
                commitAllRows([
                  ...allRows,
                  {
                    id: `all-row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    layout,
                    fullScreen: layout === '1/1',
                    enabled: true,
                    banners: Array.from({length: count}).map((_, i) => makeDefaultOfferBanner(i + 1)),
                  },
                ]);
              };
              const changeAllRowLayout = (rIdx: number, nextLayout: CategoryBannerLayout) => {
                const row = allRows[rIdx];
                if (!row) return;
                const desired =
                  nextLayout === '1/1'
                    ? 1
                    : nextLayout === '1/2'
                      ? 2
                      : nextLayout === '1/3'
                        ? 3
                        : nextLayout === '1/4'
                          ? 4
                          : Math.max(2, row.banners.length);
                const nextBanners = [...row.banners];
                while (nextBanners.length < desired) {
                  nextBanners.push(makeDefaultOfferBanner(nextBanners.length + 1));
                }
                commitAllRows(
                  allRows.map((r, i) =>
                    i === rIdx
                      ? {
                          ...r,
                          layout: nextLayout,
                          banners:
                            nextLayout === 'custom' ? nextBanners : nextBanners.slice(0, desired),
                        }
                      : r,
                  ),
                );
              };

              return (
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-3">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                        First &ldquo;All Offerings&rdquo; Multi-Column Banners (1/1, 1/2, 1/3, 1/4, Custom)
                      </h2>
                      <p className="text-xs text-[#6B5E52]">
                        Build flexible 1/1 Full, 1/2 + 1/2, 1/3 × 3, 1/4 × 4, or custom column rows directly matching the Category Banner Builder.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => jumpToColorSection('home_colors')}
                        className="px-2.5 py-1 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer whitespace-nowrap"
                      >
                        Change / Set Banner Color →
                      </button>
                      {(
                        [
                          ['1/1', '+ 1/1 Full'],
                          ['1/2', '+ 1/2 + 1/2'],
                          ['1/3', '+ 1/3 × 3'],
                          ['1/4', '+ 1/4 × 4'],
                        ] as Array<[CategoryBannerLayout, string]>
                      ).map(([layoutKey, label]) => (
                        <button
                          key={layoutKey}
                          type="button"
                          onClick={() => addAllOfferRow(layoutKey)}
                          className="px-2.5 py-1 text-[11px] font-semibold bg-white text-[#7A241D] border border-[#DFC99B] hover:bg-[#7A241D] hover:text-white rounded cursor-pointer"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {allRows.map((row, rIdx) => {
                    const gridClass =
                      row.layout === '1/1'
                        ? 'grid-cols-1'
                        : row.layout === '1/2'
                          ? 'grid-cols-1 lg:grid-cols-2'
                          : row.layout === '1/3'
                            ? 'grid-cols-1 md:grid-cols-3'
                            : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4';
                    return (
                      <div
                        key={row.id}
                        className="p-4 rounded-xl border border-[#DFC99B] bg-[#FAF7F2] space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4D9C8] pb-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#7A241D]">
                              Row {rIdx + 1}
                            </span>
                            <select
                              value={row.layout}
                              onChange={(e) =>
                                changeAllRowLayout(rIdx, e.target.value as CategoryBannerLayout)
                              }
                              className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] rounded bg-white"
                            >
                              <option value="1/1">1/1 Full Screen</option>
                              <option value="1/2">1/2 + 1/2 (2 Columns)</option>
                              <option value="1/3">1/3 × 3 (3 Columns)</option>
                              <option value="1/4">1/4 × 4 (4 Columns)</option>
                              <option value="custom">Custom ({row.banners.length} Columns)</option>
                            </select>
                            <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F1A16] px-2 py-1 rounded border border-[#E4D9C8] bg-white cursor-pointer">
                              <input
                                type="checkbox"
                                checked={row.enabled !== false}
                                onChange={(e) =>
                                  commitAllRows(
                                    allRows.map((r, i) =>
                                      i === rIdx ? {...r, enabled: e.target.checked} : r,
                                    ),
                                  )
                                }
                                className="accent-[#7A241D]"
                              />
                              <span>Active</span>
                            </label>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const nextBanners = [
                                  ...row.banners,
                                  makeDefaultOfferBanner(row.banners.length + 1),
                                ];
                                const nextLayout: CategoryBannerLayout =
                                  nextBanners.length === 1
                                    ? '1/1'
                                    : nextBanners.length === 2
                                      ? '1/2'
                                      : nextBanners.length === 3
                                        ? '1/3'
                                        : nextBanners.length === 4
                                          ? '1/4'
                                          : 'custom';
                                commitAllRows(
                                  allRows.map((r, i) =>
                                    i === rIdx
                                      ? {...r, layout: nextLayout, banners: nextBanners}
                                      : r,
                                  ),
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white text-[#7A241D] border border-[#DFC99B] rounded cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Add Slot</span>
                            </button>
                            {allRows.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  commitAllRows(allRows.filter((_, i) => i !== rIdx))
                                }
                                className="p-1.5 border border-[#E4D9C8] rounded bg-white text-[#7A241D] cursor-pointer"
                                aria-label="Remove banner row"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className={`grid ${gridClass} gap-3`}>
                          {row.banners.map((banner, bIdx) => {
                            const patchSlot = (patch: Partial<BannerBlock>) => {
                              commitAllRows(
                                allRows.map((r, i) =>
                                  i === rIdx
                                    ? {
                                        ...r,
                                        banners: r.banners.map((b, bi) =>
                                          bi === bIdx ? {...b, ...patch} : b,
                                        ),
                                      }
                                    : r,
                                ),
                              );
                            };
                            return (
                              <div
                                key={`${row.id}-slot-${bIdx}`}
                                className="p-3 bg-white border border-[#E4D9C8] rounded-lg space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7A241D]">
                                    Slot {bIdx + 1} / {row.banners.length}
                                  </p>
                                  <div className="flex items-center gap-1">
                                    {(['image', 'video'] as BannerMediaType[]).map((mode) => (
                                      <button
                                        key={mode}
                                        type="button"
                                        onClick={() => patchSlot({mediaType: mode})}
                                        className={`px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded border cursor-pointer ${
                                          (banner.mediaType || 'image') === mode
                                            ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                            : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                                        }`}
                                      >
                                        {mode}
                                      </button>
                                    ))}
                                    {row.banners.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const nextBanners = row.banners.filter(
                                            (_, bi) => bi !== bIdx,
                                          );
                                          commitAllRows(
                                            allRows.map((r, i) =>
                                              i === rIdx ? {...r, banners: nextBanners} : r,
                                            ),
                                          );
                                        }}
                                        className="p-1 text-[#7A241D] hover:bg-[#FCEEEB] rounded cursor-pointer"
                                        aria-label="Remove banner slot"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <div className="aspect-[16/9] rounded overflow-hidden border border-[#E4D9C8] bg-[#F3ECE1]">
                                  <BannerMedia
                                    mediaType={banner.mediaType}
                                    imageUrl={banner.imageUrl}
                                    videoUrl={banner.videoUrl}
                                    alt={banner.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="flex gap-1.5">
                                  <label className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold bg-[#FAF7F2] border border-[#CDBEAA] rounded cursor-pointer">
                                    <UploadCloud className="w-3.5 h-3.5 text-[#7A241D]" />
                                    <span>
                                      {uploadingTarget === `${row.id}-${bIdx}`
                                        ? 'Uploading...'
                                        : 'Upload Media'}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                                      onChange={(e) =>
                                        handleCmsMediaUpload(`${row.id}-${bIdx}`, e, (url, mediaType) =>
                                          patchSlot({
                                            mediaType,
                                            ...(mediaType === 'video'
                                              ? {videoUrl: url}
                                              : {imageUrl: url}),
                                          }),
                                        )
                                      }
                                      className="sr-only"
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openMediaPicker('all', (url, mediaType) =>
                                        patchSlot({
                                          mediaType: mediaType || banner.mediaType || 'image',
                                          ...(mediaType === 'video'
                                            ? {videoUrl: url}
                                            : {imageUrl: url}),
                                        }),
                                      )
                                    }
                                    className="px-2.5 py-1.5 text-[11px] font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] rounded cursor-pointer"
                                  >
                                    Library
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  value={
                                    banner.mediaType === 'video'
                                      ? banner.videoUrl || ''
                                      : banner.imageUrl
                                  }
                                  placeholder="Image or MP4/WebM URL"
                                  onChange={(e) =>
                                    patchSlot(
                                      banner.mediaType === 'video'
                                        ? {videoUrl: e.target.value}
                                        : {imageUrl: e.target.value},
                                    )
                                  }
                                  className="w-full px-2.5 py-1 text-[11px] font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                />
                                <input
                                  type="text"
                                  value={banner.eyebrow}
                                  placeholder="Eyebrow"
                                  onChange={(e) => patchSlot({eyebrow: e.target.value})}
                                  className="w-full px-2.5 py-1 text-[11px] border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                />
                                <input
                                  type="text"
                                  value={banner.title}
                                  placeholder="Headline"
                                  onChange={(e) => patchSlot({title: e.target.value})}
                                  className="w-full px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                />
                                <input
                                  type="text"
                                  value={banner.subtitle}
                                  placeholder="Subtitle"
                                  onChange={(e) => patchSlot({subtitle: e.target.value})}
                                  className="w-full px-2.5 py-1 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                />
                                <div className="grid grid-cols-2 gap-1.5">
                                  <input
                                    type="text"
                                    value={banner.ctaLabel}
                                    placeholder="CTA Label"
                                    onChange={(e) => patchSlot({ctaLabel: e.target.value})}
                                    className="w-full px-2 py-1 text-[11px] border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                  />
                                  <select
                                    value={banner.targetCategory}
                                    onChange={(e) => patchSlot({targetCategory: e.target.value})}
                                    className="w-full px-2 py-1 text-[11px] border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                  >
                                    <option value="All">All Offerings</option>
                                    {settings.homepage.categories.map((cat) => (
                                      <option key={cat.id} value={cat.name}>
                                        {cat.name}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {/* 2. Quick Category Cards Overview */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-3">
                <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                  Product Categories ({settings.homepage.categories.length})
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => jumpToColorSection('category_colors')}
                    className="px-2.5 py-1 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer whitespace-nowrap"
                  >
                    Change / Set Category Color →
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('categories')}
                    className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
                  >
                    Open Full Category &amp; Banner Manager →
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {settings.homepage.categories.map((cat, idx) => (
                  <div
                    key={cat.id}
                    className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg flex gap-4 items-center"
                  >
                    <div className="w-16 h-16 shrink-0 rounded overflow-hidden border border-[#E4D9C8] bg-[#F3ECE1]">
                      <ResilientImage
                        src={cat.imageUrl}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#1F1A16] truncate">{cat.name}</p>
                      <p className="text-xs text-[#6B5E52] truncate">{cat.subtitle}</p>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[#4A3F35] mt-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cat.showOnHome !== false}
                          onChange={(e) => {
                            const next = [...settings.homepage.categories];
                            next[idx] = {...cat, showOnHome: e.target.checked};
                            setSettings({
                              ...settings,
                              homepage: {...settings.homepage, categories: next},
                            });
                          }}
                          className="accent-[#7A241D]"
                        />
                        <span>Show alternating shelf on Homepage</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Multi-Story / Heritage Banners CMS */}
            {(() => {
              const storyList: StoryBannerItem[] =
                Array.isArray(settings.homepage.storyBanners) &&
                settings.homepage.storyBanners.length > 0
                  ? settings.homepage.storyBanners
                  : [
                      {
                        id: 'story-primary',
                        enabled: true,
                        ...settings.homepage.storyBanner,
                      },
                    ];

              const commitStories = (nextList: StoryBannerItem[]) => {
                const primary = nextList[0];
                setSettings({
                  ...settings,
                  homepage: {
                    ...settings.homepage,
                    storyBanners: nextList,
                    ...(primary
                      ? {
                          storyBanner: {
                            eyebrow: primary.eyebrow,
                            title: primary.title,
                            body: primary.body,
                            secondaryBody: primary.secondaryBody,
                            founderNote: primary.founderNote,
                            mediaType: primary.mediaType,
                            imageUrl: primary.imageUrl,
                            videoUrl: primary.videoUrl,
                          },
                        }
                      : {}),
                  },
                });
              };

              return (
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                        Heritage Story Banners ({storyList.length})
                      </h2>
                      <p className="text-xs text-[#6B5E52]">
                        Showcase one or multiple editorial heritage story banners with photos or videos on the homepage.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => jumpToColorSection('home_colors')}
                        className="px-2.5 py-1.5 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer whitespace-nowrap"
                      >
                        Change / Set Story Banner Color →
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          commitStories([
                            ...storyList,
                            {
                              id: `story-${Date.now().toString(36)}`,
                              enabled: true,
                              eyebrow: 'Artisan Heritage',
                              title: `Sacred Craft Chapter ${storyList.length + 1}`,
                              body: 'Rooted in generations of Himalayan & Varanasi artisan lineage, each creation undergoes authentic quality verification.',
                              secondaryBody:
                                'Packaged with love and delivered safely across India and worldwide.',
                              founderNote: 'Crafted in India · Global Dispatch',
                              mediaType: 'image',
                              imageUrl:
                                settings.homepage.storyBanner.imageUrl ||
                                '/src/assets/images/banner_summer_sanctum_1796473100604.jpg',
                              videoUrl: '',
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add More Story Banner</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {storyList.map((story, sIdx) => {
                      const patchStory = (patch: Partial<StoryBannerItem>) =>
                        commitStories(
                          storyList.map((item, idx) =>
                            idx === sIdx ? {...item, ...patch} : item,
                          ),
                        );

                      return (
                        <div
                          key={story.id}
                          className="p-4 rounded-xl border border-[#E4D9C8] bg-[#FAF7F2] space-y-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4D9C8] pb-2">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#7A241D] shrink-0">
                                Story Banner {sIdx + 1}
                              </span>
                              <input
                                type="text"
                                value={story.blockName || ''}
                                onChange={(e) => patchStory({blockName: e.target.value})}
                                placeholder="Block reference name (optional)..."
                                title="Edit story banner block name for internal reference"
                                aria-label="Story banner reference name"
                                className="min-w-0 flex-1 max-w-xs px-2 py-1 text-xs font-medium text-[#1F1A16] bg-white border border-[#E4D9C8] focus:border-[#7A241D] rounded"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F1A16] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={story.enabled !== false}
                                  onChange={(e) => patchStory({enabled: e.target.checked})}
                                  className="accent-[#7A241D]"
                                />
                                <span>Active</span>
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  commitStories([
                                    ...storyList,
                                    {
                                      ...story,
                                      id: `story-copy-${Date.now().toString(36)}`,
                                      title: `${story.title} (Copy)`,
                                    },
                                  ])
                                }
                                title="Duplicate Story Banner"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-white border border-[#E4D9C8] rounded cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                                <span>Duplicate</span>
                              </button>
                              {storyList.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    commitStories(storyList.filter((_, idx) => idx !== sIdx))
                                  }
                                  className="p-1.5 text-[#7A241D] bg-white border border-[#E4D9C8] rounded cursor-pointer"
                                  aria-label="Remove story banner"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                            <div className="lg:col-span-7 space-y-3">
                              <div>
                                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                                  Eyebrow Label
                                </label>
                                <input
                                  type="text"
                                  value={story.eyebrow}
                                  onChange={(e) => patchStory({eyebrow: e.target.value})}
                                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                                  Story Heading
                                </label>
                                <input
                                  type="text"
                                  value={story.title}
                                  onChange={(e) => patchStory({title: e.target.value})}
                                  className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                                  Primary Story Paragraph
                                </label>
                                <textarea
                                  rows={3}
                                  value={story.body}
                                  onChange={(e) => patchStory({body: e.target.value})}
                                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                                  Secondary Story Paragraph
                                </label>
                                <textarea
                                  rows={2}
                                  value={story.secondaryBody}
                                  onChange={(e) => patchStory({secondaryBody: e.target.value})}
                                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                                  Artisan / Sanctum Caption
                                </label>
                                <input
                                  type="text"
                                  value={story.founderNote}
                                  onChange={(e) => patchStory({founderNote: e.target.value})}
                                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-white"
                                />
                              </div>
                            </div>

                            <div className="lg:col-span-5 space-y-3">
                              <div className="aspect-[16/9] rounded-lg overflow-hidden border border-[#E4D9C8] bg-[#F3ECE1]">
                                <BannerMedia
                                  mediaType={story.mediaType}
                                  imageUrl={story.imageUrl}
                                  videoUrl={story.videoUrl}
                                  alt={story.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="flex gap-2">
                                {(['image', 'video'] as BannerMediaType[]).map((mode) => (
                                  <button
                                    key={mode}
                                    type="button"
                                    onClick={() => patchStory({mediaType: mode})}
                                    className={`px-2.5 py-1 text-[11px] font-semibold uppercase rounded border cursor-pointer ${
                                      (story.mediaType || 'image') === mode
                                        ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                        : 'bg-white text-[#1F1A16] border-[#E4D9C8]'
                                    }`}
                                  >
                                    {mode}
                                  </button>
                                ))}
                              </div>
                              <div className="flex gap-2">
                                <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#1F1A16] bg-white hover:bg-[#EAE0CF] border border-[#CDBEAA] rounded cursor-pointer">
                                  <UploadCloud className="w-4 h-4 text-[#7A241D]" />
                                  <span>
                                    {uploadingTarget === `story-${sIdx}`
                                      ? 'Uploading...'
                                      : 'Upload Photo / Video'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                                    onChange={(e) =>
                                      handleCmsMediaUpload(`story-${sIdx}`, e, (url, mediaType) =>
                                        patchStory({
                                          mediaType,
                                          ...(mediaType === 'video'
                                            ? {videoUrl: url}
                                            : {imageUrl: url}),
                                        }),
                                      )
                                    }
                                    className="sr-only"
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openMediaPicker('all', (url, mediaType) =>
                                      patchStory({
                                        mediaType: mediaType || story.mediaType || 'image',
                                        ...(mediaType === 'video'
                                          ? {videoUrl: url}
                                          : {imageUrl: url}),
                                      }),
                                    )
                                  }
                                  className="px-3 py-2 text-xs font-semibold text-[#7A241D] bg-white border border-[#DFC99B] rounded cursor-pointer"
                                >
                                  Media Library
                                </button>
                              </div>
                              <input
                                type="text"
                                value={
                                  story.mediaType === 'video'
                                    ? story.videoUrl || ''
                                    : story.imageUrl
                                }
                                placeholder="Image or Video URL"
                                onChange={(e) =>
                                  patchStory(
                                    story.mediaType === 'video'
                                      ? {videoUrl: e.target.value}
                                      : {imageUrl: e.target.value},
                                  )
                                }
                                className="w-full px-2.5 py-1.5 text-[11px] font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* 4. Devotee Testimonials CMS */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-3">
                <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                  Customer Testimonials ({settings.homepage.testimonials.length})
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => jumpToColorSection('testimonials_colors')}
                    className="px-2.5 py-1 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer whitespace-nowrap"
                  >
                    Change / Set Testimonial Color →
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        homepage: {
                          ...settings.homepage,
                          testimonials: [
                            ...settings.homepage.testimonials,
                            {
                              id: `test-${Date.now().toString().slice(-4)}`,
                              customerName: 'New Devotee',
                              locationRole: 'India · Verified Buyer',
                              productPurchased: 'Nirakar Rudraksha',
                              quote: 'Exceptional quality, timely delivery, and peaceful energy.',
                            },
                          ],
                        },
                      })
                    }
                    className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
                  >
                    + Add Testimonial
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {settings.homepage.testimonials.map((t, idx) => (
                  <div
                    key={t.id}
                    className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <input
                        type="text"
                        value={t.customerName}
                        placeholder="Customer Name"
                        onChange={(e) => {
                          const next = [...settings.homepage.testimonials];
                          next[idx] = {...t, customerName: e.target.value};
                          setSettings({
                            ...settings,
                            homepage: {...settings.homepage, testimonials: next},
                          });
                        }}
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] rounded bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            homepage: {
                              ...settings.homepage,
                              testimonials: [
                                ...settings.homepage.testimonials,
                                {
                                  ...t,
                                  id: `test-copy-${Date.now().toString(36).slice(-4)}`,
                                  customerName: `${t.customerName} (Copy)`,
                                },
                              ],
                            },
                          })
                        }
                        className="p-1.5 text-[#8C7E70] hover:text-[#7A241D] cursor-pointer shrink-0"
                        title="Duplicate testimonial"
                        aria-label="Duplicate testimonial"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {settings.homepage.testimonials.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              homepage: {
                                ...settings.homepage,
                                testimonials: settings.homepage.testimonials.filter(
                                  (_, i) => i !== idx,
                                ),
                              },
                            })
                          }
                          className="p-1.5 text-[#8C7E70] hover:text-[#7A241D] cursor-pointer shrink-0"
                          aria-label="Remove testimonial"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={t.locationRole}
                      placeholder="City · Role"
                      onChange={(e) => {
                        const next = [...settings.homepage.testimonials];
                        next[idx] = {...t, locationRole: e.target.value};
                        setSettings({
                          ...settings,
                          homepage: {...settings.homepage, testimonials: next},
                        });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                    />
                    <input
                      type="text"
                      value={t.productPurchased}
                      placeholder="Product Purchased"
                      onChange={(e) => {
                        const next = [...settings.homepage.testimonials];
                        next[idx] = {...t, productPurchased: e.target.value};
                        setSettings({
                          ...settings,
                          homepage: {...settings.homepage, testimonials: next},
                        });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                    />
                    <textarea
                      rows={3}
                      value={t.quote}
                      onChange={(e) => {
                        const next = [...settings.homepage.testimonials];
                        next[idx] = {...t, quote: e.target.value};
                        setSettings({
                          ...settings,
                          homepage: {...settings.homepage, testimonials: next},
                        });
                      }}
                      className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 5. Google Business Reviews CMS */}
            {settings.homepage.googleReviews && (
              <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                      Google Business Profile Reviews
                    </h2>
                    <p className="text-xs text-[#6B5E52]">
                      Update your Google rating, review count, Google Maps URL, and verified
                      review cards shown on the storefront.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => jumpToColorSection('google_reviews_colors')}
                      className="px-2.5 py-1 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer whitespace-nowrap"
                    >
                      Change / Set Google Reviews Color →
                    </button>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1A16] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.homepage.googleReviews.enabled}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            homepage: {
                              ...settings.homepage,
                              googleReviews: {
                                ...settings.homepage.googleReviews!,
                                enabled: e.target.checked,
                              },
                            },
                          })
                        }
                        className="accent-[#7A241D]"
                      />
                      <span>Show on Storefront</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const newRev: GoogleReviewItem = {
                          id: `gr-${Date.now().toString().slice(-4)}`,
                          reviewerName: 'New Google Reviewer',
                          rating: 5,
                          relativeTime: 'Just now',
                          reviewText: 'Authentic sacred artifacts and smooth Shiprocket delivery.',
                          verifiedPurchase: 'Certified Rudraksha',
                        };
                        setSettings({
                          ...settings,
                          homepage: {
                            ...settings.homepage,
                            googleReviews: {
                              ...settings.homepage.googleReviews!,
                              reviews: [...settings.homepage.googleReviews!.reviews, newRev],
                            },
                          },
                        });
                      }}
                      className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
                    >
                      + Add Google Review
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Google Business Name
                    </label>
                    <input
                      type="text"
                      value={settings.homepage.googleReviews.businessName}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          homepage: {
                            ...settings.homepage,
                            googleReviews: {
                              ...settings.homepage.googleReviews!,
                              businessName: e.target.value,
                            },
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Average Star Rating
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={settings.homepage.googleReviews.rating}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          homepage: {
                            ...settings.homepage,
                            googleReviews: {
                              ...settings.homepage.googleReviews!,
                              rating: Number(e.target.value || 4.9),
                            },
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs tabular-nums border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Total Google Reviews
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settings.homepage.googleReviews.totalReviews}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          homepage: {
                            ...settings.homepage,
                            googleReviews: {
                              ...settings.homepage.googleReviews!,
                              totalReviews: Number(e.target.value || 0),
                            },
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs tabular-nums border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Google Maps / Business Profile URL
                  </label>
                  <input
                    type="url"
                    value={settings.homepage.googleReviews.googleProfileUrl}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        homepage: {
                          ...settings.homepage,
                          googleReviews: {
                            ...settings.homepage.googleReviews!,
                            googleProfileUrl: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {settings.homepage.googleReviews.reviews.map((rev, idx) => (
                    <div
                      key={rev.id}
                      className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={rev.reviewerName}
                          placeholder="Reviewer Name"
                          onChange={(e) => {
                            const next = [...settings.homepage.googleReviews!.reviews];
                            next[idx] = {...rev, reviewerName: e.target.value};
                            setSettings({
                              ...settings,
                              homepage: {
                                ...settings.homepage,
                                googleReviews: {...settings.homepage.googleReviews!, reviews: next},
                              },
                            });
                          }}
                          className="flex-1 px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] rounded bg-white"
                        />
                        {settings.homepage.googleReviews!.reviews.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSettings({
                                ...settings,
                                homepage: {
                                  ...settings.homepage,
                                  googleReviews: {
                                    ...settings.homepage.googleReviews!,
                                    reviews: settings.homepage.googleReviews!.reviews.filter(
                                      (_, i) => i !== idx,
                                    ),
                                  },
                                },
                              })
                            }
                            className="p-1.5 text-[#8C7E70] hover:text-[#7A241D] cursor-pointer"
                            aria-label="Remove Google review"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={rev.rating}
                          onChange={(e) => {
                            const next = [...settings.homepage.googleReviews!.reviews];
                            next[idx] = {...rev, rating: Number(e.target.value)};
                            setSettings({
                              ...settings,
                              homepage: {
                                ...settings.homepage,
                                googleReviews: {...settings.homepage.googleReviews!, reviews: next},
                              },
                            });
                          }}
                          className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                        >
                          {[5, 4, 3, 2, 1].map((r) => (
                            <option key={r} value={r}>
                              {r} Stars
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={rev.relativeTime}
                          placeholder="e.g. 2 weeks ago"
                          onChange={(e) => {
                            const next = [...settings.homepage.googleReviews!.reviews];
                            next[idx] = {...rev, relativeTime: e.target.value};
                            setSettings({
                              ...settings,
                              homepage: {
                                ...settings.homepage,
                                googleReviews: {...settings.homepage.googleReviews!, reviews: next},
                              },
                            });
                          }}
                          className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <input
                        type="text"
                        value={rev.verifiedPurchase || ''}
                        placeholder="Item Bought"
                        onChange={(e) => {
                          const next = [...settings.homepage.googleReviews!.reviews];
                          next[idx] = {...rev, verifiedPurchase: e.target.value};
                          setSettings({
                            ...settings,
                            homepage: {
                              ...settings.homepage,
                              googleReviews: {...settings.homepage.googleReviews!, reviews: next},
                            },
                          });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                      />
                      <textarea
                        rows={3}
                        value={rev.reviewText}
                        onChange={(e) => {
                          const next = [...settings.homepage.googleReviews!.reviews];
                          next[idx] = {...rev, reviewText: e.target.value};
                          setSettings({
                            ...settings,
                            homepage: {
                              ...settings.homepage,
                              googleReviews: {...settings.homepage.googleReviews!, reviews: next},
                            },
                          });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <ReviewAndTestimonialStylePicker
              settings={settings}
              setSettings={setSettings}
              onSaveSettings={handleSaveSettings}
              savingSettings={savingSettings}
              onJumpToColorSection={jumpToColorSection}
            />

            <ProductDesignAndCtaStudio
              settings={settings}
              setSettings={setSettings}
              onSaveSettings={handleSaveSettings}
              savingSettings={savingSettings}
              onJumpToColorSection={jumpToColorSection}
            />
          </div>
        )}

        {/* TAB 3C: Category Manager + Per-Category 1/2 Split & 1 Whole Banner CMS */}
        {activeTab === 'categories' && settings && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                  Categories &amp; Alternating Section Banners
                </h1>
                <p className="text-sm text-[#6B5E52]">
                  Create or rename product categories and build flexible alternating section banner
                  rows shown inside each dedicated category page link.
                </p>
              </div>
              <button
                type="button"
                onClick={() => jumpToColorSection('category_colors')}
                className="px-4 py-2 text-xs font-semibold text-[#7A241D] bg-white border border-[#DFC99B] hover:bg-[#FAF7F2] rounded-md cursor-pointer whitespace-nowrap"
              >
                Change / Set Category Colors →
              </button>
            </div>

            {/* Create New Category Card */}
            <form
              onSubmit={handleCreateCategory}
              className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2.5">
                Add New Product Category
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Category Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={newCatName}
                    onChange={(e) => {
                      setNewCatName(e.target.value);
                      if (!newCatSlug) setNewCatSlug(slugify(e.target.value));
                    }}
                    placeholder="e.g. Temple Incense & Diyas"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    URL Slug / Permalink
                  </label>
                  <input
                    type="text"
                    value={newCatSlug}
                    onChange={(e) => setNewCatSlug(e.target.value)}
                    placeholder="temple-incense or /c/incense"
                    className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={newCatSubtitle}
                    onChange={(e) => setNewCatSubtitle(e.target.value)}
                    placeholder="Handcrafted temple dhoop, lamps & worship kits"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div className="md:col-span-3 flex items-center gap-2">
                  <label className="flex-1 text-center px-3 py-2 text-xs font-semibold text-[#1F1A16] bg-[#F3ECE1] border border-[#CDBEAA] rounded cursor-pointer">
                    {uploadingTarget === 'new-cat' ? 'Uploading...' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) =>
                        handleCmsImageUpload('new-cat', e, (url) => setNewCatImage(url))
                      }
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={savingCategory}
                    className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer shrink-0"
                  >
                    {savingCategory ? 'Creating...' : '+ Create'}
                  </button>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#4A3F35] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCatShowOnHome}
                  onChange={(e) => setNewCatShowOnHome(e.target.checked)}
                  className="accent-[#7A241D]"
                />
                <span>Show this category + split/full banner rhythm on Homepage</span>
              </label>
            </form>

            {/* Existing Categories & Per-Category Split/Full Banners */}
            <div className="space-y-6">
              {settings.homepage.categories.map((cat, idx) => {
                const count = products.filter(
                  (p) => p.category.toLowerCase() === cat.name.toLowerCase(),
                ).length;

                const updateCatField = (patch: Partial<CategoryHighlight>) => {
                  const nextCats = [...settings.homepage.categories];
                  nextCats[idx] = {...cat, ...patch};
                  setSettings({
                    ...settings,
                    homepage: {...settings.homepage, categories: nextCats},
                  });
                };

                const moveCategory = (from: number, to: number) => {
                  if (to < 0 || to >= settings.homepage.categories.length || from === to) return;
                  const nextCats = [...settings.homepage.categories];
                  const [moved] = nextCats.splice(from, 1);
                  nextCats.splice(to, 0, moved);
                  setSettings({
                    ...settings,
                    homepage: {...settings.homepage, categories: nextCats},
                  });
                };

                return (
                  <div
                    key={cat.id}
                    draggable
                    onDragStart={() => setDragCategoryIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragCategoryIdx !== null) moveCategory(dragCategoryIdx, idx);
                      setDragCategoryIdx(null);
                    }}
                    className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-4">
                      <div className="flex items-center gap-4">
                        <GripVertical className="w-5 h-5 text-[#6B5E52] cursor-grab shrink-0" />
                        <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#E4D9C8] bg-[#F3ECE1] shrink-0">
                          <ResilientImage
                            src={cat.imageUrl}
                            alt={cat.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <h3 className="font-display text-2xl font-semibold text-[#1F1A16]">
                            {cat.name}{' '}
                            <span className="text-xs font-sans font-normal text-[#6B5E52]">
                              ({count} product{count === 1 ? '' : 's'})
                            </span>
                          </h3>
                          <p className="text-xs text-[#6B5E52] font-mono-tabular">/category/{cat.slug}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveCategory(idx, idx - 1)}
                          className="p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] disabled:opacity-40 cursor-pointer"
                          aria-label="Move category up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === settings.homepage.categories.length - 1}
                          onClick={() => moveCategory(idx, idx + 1)}
                          className="p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] disabled:opacity-40 cursor-pointer"
                          aria-label="Move category down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={savingCategory}
                          onClick={() => void handleDuplicateCategory(cat)}
                          title="Duplicate Category"
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#1F1A16] border border-[#E4D9C8] hover:bg-[#FAF7F2] rounded cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Duplicate</span>
                        </button>
                        <button
                          type="button"
                          disabled={savingCategory}
                          onClick={() => handleUpdateCategory(cat)}
                          className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
                        >
                          Save Category &amp; Banners
                        </button>
                        {settings.homepage.categories.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            className="px-3 py-2 text-xs font-semibold text-[#7A241D] border border-[#E4D9C8] hover:bg-[#FAF7F2] rounded cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-3">
                        <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                          Category Name
                        </label>
                        <input
                          type="text"
                          value={cat.name}
                          onChange={(e) => updateCatField({name: e.target.value})}
                          className="w-full px-3 py-2 text-xs font-semibold border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                      <div className="md:col-span-5">
                        <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                          URL Slug / Custom Permalink (SEO &amp; Sitemap)
                        </label>
                        <input
                          type="text"
                          value={formatUnifiedSlugPermalink(cat.slug, cat.customPermalink)}
                          onChange={(e) => {
                            const parsed = parseUnifiedSlugPermalink(e.target.value, cat.slug);
                            updateCatField({
                              slug: parsed.slug,
                              customPermalink: parsed.customPermalink,
                            });
                          }}
                          placeholder={`e.g. ${cat.slug} or /c/${cat.slug}`}
                          className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                        <p className="text-[10px] text-[#6B5E52] mt-0.5 font-mono-tabular truncate">
                          Live &amp; Sitemap URL: {cat.customPermalink?.trim() ? cat.customPermalink : `/category/${cat.slug}`}
                        </p>
                      </div>
                      <div className="md:col-span-4">
                        <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                          Subtitle
                        </label>
                        <input
                          type="text"
                          value={cat.subtitle}
                          onChange={(e) => updateCatField({subtitle: e.target.value})}
                          className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                      <div className="md:col-span-3 flex items-end gap-2">
                        <label className="flex-1 text-center px-3 py-2 text-xs font-semibold text-[#1F1A16] bg-[#F3ECE1] border border-[#CDBEAA] rounded cursor-pointer">
                          {uploadingTarget === `${cat.id}-thumb` ? 'Uploading...' : 'Change Photo'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) =>
                              handleCmsImageUpload(`${cat.id}-thumb`, e, (url) =>
                                updateCatField({imageUrl: url}),
                              )
                            }
                            className="sr-only"
                          />
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-xs text-[#1F1A16] pb-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cat.showOnHome !== false}
                            onChange={(e) => updateCatField({showOnHome: e.target.checked})}
                            className="accent-[#7A241D]"
                          />
                          <span>Home</span>
                        </label>
                      </div>
                    </div>

                    <ImageMotionControl
                      imageUrl={cat.imageUrl}
                      value={cat.imageMotion}
                      onChange={(nextMotion) => updateCatField({imageMotion: nextMotion})}
                      label={`${cat.name} Image — 360° & Motion (Rotate / Jump / Hover)`}
                      compact
                    />

                    {/* Category Countdown Timer Controls */}
                    <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <label className="md:col-span-3 inline-flex items-center gap-2 text-xs font-semibold text-[#7A241D] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(cat.countdownEnabled)}
                          onChange={(e) =>
                            updateCatField({
                              countdownEnabled: e.target.checked,
                              countdownEndsAt:
                                e.target.checked && !cat.countdownEndsAt
                                  ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
                                  : cat.countdownEndsAt,
                            })
                          }
                          className="accent-[#7A241D]"
                        />
                        <span>Category Countdown Timer ({cat.countdownEnabled ? 'ON' : 'OFF'})</span>
                      </label>
                      <div className="md:col-span-5">
                        <input
                          type="text"
                          value={cat.countdownLabel || ''}
                          onChange={(e) => updateCatField({countdownLabel: e.target.value})}
                          placeholder={`${cat.name} Sanctum Offer Ends In`}
                          className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                      <div className="md:col-span-4">
                        <input
                          type="datetime-local"
                          value={toDatetimeLocalValue(cat.countdownEndsAt)}
                          onChange={(e) =>
                            updateCatField({
                              countdownEndsAt: e.target.value
                                ? new Date(e.target.value).toISOString()
                                : '',
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                        />
                      </div>
                    </div>

                    {/* Category Showcase Side Decorative Icons (Left & Right ON/OFF + Icon Pickers) */}
                    <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#1F1A16]">
                            Category Heading Left &amp; Right Decorative Icons
                          </p>
                          <p className="text-[11px] text-[#6B5E52]">
                            Switch side icons ON/OFF or assign Tarot, Palm Reading, Angel, Om, Cross, Yoga, or Festival icons to the left &amp; right of &ldquo;{cat.name}&rdquo;.
                          </p>
                        </div>
                        <label className="inline-flex items-center gap-2 font-semibold text-[#7A241D] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cat.showSideIcons !== false}
                            onChange={(e) => updateCatField({showSideIcons: e.target.checked})}
                            className="accent-[#7A241D]"
                          />
                          <span>Side Icons ({cat.showSideIcons !== false ? 'ON' : 'OFF'})</span>
                        </label>
                      </div>
                      {cat.showSideIcons !== false && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <SacredIconPicker
                              label="Left Side Icon"
                              value={cat.leftIconKey || 'default_ornament'}
                              allowDefaultOrnament
                              onChange={(k) => updateCatField({leftIconKey: k})}
                            />
                            <input
                              value={cat.leftIconUrl || ''}
                              onChange={(e) => updateCatField({leftIconUrl: e.target.value})}
                              placeholder="Optional Custom Left Icon Image URL"
                              className="w-full px-2.5 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <SacredIconPicker
                              label="Right Side Icon"
                              value={cat.rightIconKey || 'default_ornament'}
                              allowDefaultOrnament
                              onChange={(k) => updateCatField({rightIconKey: k})}
                            />
                            <input
                              value={cat.rightIconUrl || ''}
                              onChange={(e) => updateCatField({rightIconUrl: e.target.value})}
                              placeholder="Optional Custom Right Icon Image URL"
                              className="w-full px-2.5 py-1 border border-[#E4D9C8] rounded bg-white text-[11px]"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Flexible Multi-Column Alternating Section Banner Builder (1/1 Full, 1/2, 1/3, 1/4, Custom + Rows) */}
                    {(() => {
                      const bannerRows = getEffectiveCategoryBannerRows(cat);
                      const commitRows = (nextRows: CategoryBannerRow[]) => {
                        const firstMulti = nextRows.find((r) => r.layout !== '1/1' && r.banners.length >= 2);
                        const firstFull = nextRows.find((r) => r.layout === '1/1' && r.banners[0]);
                        updateCatField({
                          bannerRows: nextRows,
                          splitLeftBanner: firstMulti?.banners[0] ?? cat.splitLeftBanner,
                          splitRightBanner: firstMulti?.banners[1] ?? cat.splitRightBanner,
                          fullBanner: firstFull?.banners[0] ?? cat.fullBanner,
                        });
                      };

                      const addBannerRowPreset = (layout: CategoryBannerLayout) => {
                        const countMap: Record<CategoryBannerLayout, number> = {
                          '1/1': 1,
                          '1/2': 2,
                          '1/3': 3,
                          '1/4': 4,
                          custom: 5,
                        };
                        const count = countMap[layout] || 2;
                        const rowId = `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                        const banners: BannerBlock[] = Array.from({length: count}).map((_, bIdx) =>
                          createDefaultBannerCardForCategory(cat, bIdx + 1),
                        );
                        commitRows([
                          ...bannerRows,
                          {
                            id: rowId,
                            layout,
                            fullScreen: layout === '1/1',
                            enabled: true,
                            banners,
                          },
                        ]);
                      };

                      const moveBannerRow = (fromIdx: number, toIdx: number) => {
                        if (toIdx < 0 || toIdx >= bannerRows.length) return;
                        const copy = [...bannerRows];
                        const [moved] = copy.splice(fromIdx, 1);
                        copy.splice(toIdx, 0, moved);
                        commitRows(copy);
                      };

                      const updateRowAt = (rIdx: number, patch: Partial<CategoryBannerRow>) => {
                        commitRows(
                          bannerRows.map((r, i) => (i === rIdx ? {...r, ...patch} : r)),
                        );
                      };

                      const changeRowLayout = (rIdx: number, nextLayout: CategoryBannerLayout) => {
                        const row = bannerRows[rIdx];
                        if (!row) return;
                        const targetCountMap: Record<CategoryBannerLayout, number> = {
                          '1/1': 1,
                          '1/2': 2,
                          '1/3': 3,
                          '1/4': 4,
                          custom: Math.max(2, row.banners.length),
                        };
                        const desired = targetCountMap[nextLayout];
                        const nextBanners = [...row.banners];
                        while (nextBanners.length < desired) {
                          nextBanners.push(
                            createDefaultBannerCardForCategory(cat, nextBanners.length + 1),
                          );
                        }
                        updateRowAt(rIdx, {
                          layout: nextLayout,
                          banners:
                            nextLayout === 'custom' ? nextBanners : nextBanners.slice(0, desired),
                          fullScreen: nextLayout === '1/1' ? row.fullScreen !== false : row.fullScreen,
                        });
                      };

                      const addColumnBannerToRow = (rIdx: number) => {
                        const row = bannerRows[rIdx];
                        if (!row) return;
                        const nextBanners = [
                          ...row.banners,
                          createDefaultBannerCardForCategory(cat, row.banners.length + 1),
                        ];
                        const nextLayout: CategoryBannerLayout =
                          nextBanners.length === 1
                            ? '1/1'
                            : nextBanners.length === 2
                              ? '1/2'
                              : nextBanners.length === 3
                                ? '1/3'
                                : nextBanners.length === 4
                                  ? '1/4'
                                  : 'custom';
                        updateRowAt(rIdx, {
                          layout: nextLayout,
                          banners: nextBanners,
                        });
                      };

                      const removeColumnBannerFromRow = (rIdx: number, bIdx: number) => {
                        const row = bannerRows[rIdx];
                        if (!row || row.banners.length <= 1) return;
                        const nextBanners = row.banners.filter((_, i) => i !== bIdx);
                        const nextLayout: CategoryBannerLayout =
                          nextBanners.length === 1
                            ? '1/1'
                            : nextBanners.length === 2
                              ? '1/2'
                              : nextBanners.length === 3
                                ? '1/3'
                                : nextBanners.length === 4
                                  ? '1/4'
                                  : 'custom';
                        updateRowAt(rIdx, {layout: nextLayout, banners: nextBanners});
                      };

                      const updateBannerCardAt = (
                        rIdx: number,
                        bIdx: number,
                        patch: Partial<BannerBlock>,
                      ) => {
                        const row = bannerRows[rIdx];
                        if (!row) return;
                        updateRowAt(rIdx, {
                          banners: row.banners.map((b, i) => (i === bIdx ? {...b, ...patch} : b)),
                        });
                      };

                      return (
                        <div className="pt-2 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
                            <div>
                              <p className="text-xs font-semibold text-[#1F1A16]">
                                Alternating Section Banner Rows ({bannerRows.length} row
                                {bannerRows.length === 1 ? '' : 's'})
                              </p>
                              <p className="text-[11px] text-[#6B5E52]">
                                Add Full Screen (1/1), 1/2 + 1/2, 1/3 × 3, 1/4 × 4, or custom
                                multi-column banner rows under &ldquo;{cat.name}&rdquo;. Click +
                                inside any row to add more columns.
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {(
                                [
                                  ['1/1', '+ Full Screen (1/1)'],
                                  ['1/2', '+ 1/2 + 1/2'],
                                  ['1/3', '+ 1/3 × 3'],
                                  ['1/4', '+ 1/4 × 4'],
                                  ['custom', '+ 5 Col / Custom'],
                                ] as Array<[CategoryBannerLayout, string]>
                              ).map(([layoutKey, btnLabel]) => (
                                <button
                                  key={layoutKey}
                                  type="button"
                                  onClick={() => addBannerRowPreset(layoutKey)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-white text-[#7A241D] border border-[#DFC99B] hover:bg-[#7A241D] hover:text-white rounded cursor-pointer transition-colors"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>{btnLabel.replace(/^\+\s*/, '')}</span>
                                </button>
                              ))}
                            </div>
                          </div>

                          {bannerRows.length === 0 && (
                            <div className="p-4 rounded-lg border border-dashed border-[#CDBEAA] bg-[#FAF7F2] text-center text-xs text-[#6B5E52]">
                              No section banner rows added for this category yet. Use the + layout
                              buttons above to add Full Screen, 1/2, 1/3, or 1/4 banner rows.
                            </div>
                          )}

                          {bannerRows.map((row, rIdx) => {
                            const gridClass =
                              row.layout === '1/1'
                                ? 'grid-cols-1'
                                : row.layout === '1/2'
                                  ? 'grid-cols-1 lg:grid-cols-2'
                                  : row.layout === '1/3'
                                    ? 'grid-cols-1 md:grid-cols-3'
                                    : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4';
                            return (
                              <div
                                key={row.id}
                                className="p-4 rounded-xl border border-[#DFC99B] bg-[#FAF7F2] space-y-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4D9C8] pb-2.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#7A241D]">
                                      Row {rIdx + 1}
                                    </span>
                                    <select
                                      value={row.layout}
                                      onChange={(e) =>
                                        changeRowLayout(rIdx, e.target.value as CategoryBannerLayout)
                                      }
                                      className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] rounded bg-white"
                                    >
                                      <option value="1/1">Full Screen / 1 Column (1/1)</option>
                                      <option value="1/2">2 Columns (1/2 + 1/2)</option>
                                      <option value="1/3">3 Columns (1/3 × 3)</option>
                                      <option value="1/4">4 Columns (1/4 × 4)</option>
                                      <option value="custom">
                                        Custom ({row.banners.length} Columns)
                                      </option>
                                    </select>
                                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F1A16] px-2 py-1 rounded border border-[#E4D9C8] bg-white cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(row.fullScreen)}
                                        onChange={(e) =>
                                          updateRowAt(rIdx, {fullScreen: e.target.checked})
                                        }
                                        className="accent-[#7A241D]"
                                      />
                                      <span>Full Screen Edge-to-Edge</span>
                                    </label>
                                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F1A16] px-2 py-1 rounded border border-[#E4D9C8] bg-white cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={row.enabled !== false}
                                        onChange={(e) =>
                                          updateRowAt(rIdx, {enabled: e.target.checked})
                                        }
                                        className="accent-[#7A241D]"
                                      />
                                      <span>Active</span>
                                    </label>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => addColumnBannerToRow(rIdx)}
                                      title="Add one more banner card to this row"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white text-[#7A241D] border border-[#DFC99B] hover:bg-[#7A241D] hover:text-white rounded cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" />
                                      <span>Add Banner</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={rIdx === 0}
                                      onClick={() => moveBannerRow(rIdx, rIdx - 1)}
                                      className="p-1.5 border border-[#E4D9C8] rounded bg-white disabled:opacity-40 cursor-pointer"
                                      aria-label="Move banner row up"
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={rIdx === bannerRows.length - 1}
                                      onClick={() => moveBannerRow(rIdx, rIdx + 1)}
                                      className="p-1.5 border border-[#E4D9C8] rounded bg-white disabled:opacity-40 cursor-pointer"
                                      aria-label="Move banner row down"
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        commitRows(bannerRows.filter((_, i) => i !== rIdx))
                                      }
                                      className="p-1.5 border border-[#E4D9C8] rounded bg-white text-[#7A241D] hover:bg-[#FCEEEB] cursor-pointer"
                                      aria-label="Delete banner row"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>

                                <div className={`grid ${gridClass} gap-3`}>
                                  {row.banners.map((b, bIdx) => (
                                    <div
                                      key={`${row.id}-b-${bIdx}`}
                                      className="p-3 bg-white border border-[#E4D9C8] rounded-lg space-y-2"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7A241D]">
                                          Banner {bIdx + 1} / {row.banners.length}
                                        </p>
                                        <div className="flex items-center gap-1">
                                          {(['image', 'video'] as BannerMediaType[]).map((mode) => (
                                            <button
                                              key={mode}
                                              type="button"
                                              onClick={() =>
                                                updateBannerCardAt(rIdx, bIdx, {mediaType: mode})
                                              }
                                              className={`px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded border cursor-pointer ${
                                                (b.mediaType || 'image') === mode
                                                  ? 'bg-[#7A241D] text-white border-[#7A241D]'
                                                  : 'bg-[#FAF7F2] text-[#1F1A16] border-[#E4D9C8]'
                                              }`}
                                            >
                                              {mode}
                                            </button>
                                          ))}
                                          {row.banners.length > 1 && (
                                            <button
                                              type="button"
                                              onClick={() => removeColumnBannerFromRow(rIdx, bIdx)}
                                              title="Remove this banner from row"
                                              className="p-1 text-[#7A241D] hover:bg-[#FCEEEB] rounded cursor-pointer"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          )}
                                        </div>
                                      </div>

                                      <div className="aspect-[16/9] rounded overflow-hidden border border-[#E4D9C8] bg-[#F3ECE1]">
                                        <BannerMedia
                                          mediaType={b.mediaType}
                                          imageUrl={b.imageUrl || cat.imageUrl}
                                          videoUrl={b.videoUrl}
                                          alt={b.title || cat.name}
                                          className="w-full h-full object-cover"
                                        />
                                      </div>

                                      <label className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold bg-[#FAF7F2] border border-[#CDBEAA] rounded cursor-pointer">
                                        <UploadCloud className="w-3.5 h-3.5 text-[#7A241D]" />
                                        <span>
                                          {uploadingTarget === `${cat.id}-${row.id}-${bIdx}`
                                            ? 'Uploading...'
                                            : 'Upload Image or Video'}
                                        </span>
                                        <input
                                          type="file"
                                          accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                                          onChange={(e) =>
                                            handleCmsMediaUpload(
                                              `${cat.id}-${row.id}-${bIdx}`,
                                              e,
                                              (url, mediaType) =>
                                                updateBannerCardAt(rIdx, bIdx, {
                                                  mediaType,
                                                  ...(mediaType === 'video'
                                                    ? {videoUrl: url}
                                                    : {imageUrl: url}),
                                                }),
                                            )
                                          }
                                          className="sr-only"
                                        />
                                      </label>

                                      <input
                                        type="text"
                                        value={
                                          b.mediaType === 'video' ? b.videoUrl || '' : b.imageUrl || ''
                                        }
                                        placeholder="Image or MP4/WebM URL"
                                        onChange={(e) =>
                                          updateBannerCardAt(
                                            rIdx,
                                            bIdx,
                                            b.mediaType === 'video'
                                              ? {videoUrl: e.target.value}
                                              : {imageUrl: e.target.value},
                                          )
                                        }
                                        className="w-full px-2.5 py-1 text-[11px] font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                      />
                                      <input
                                        type="text"
                                        value={b.eyebrow || ''}
                                        placeholder="Eyebrow Label (optional)"
                                        onChange={(e) =>
                                          updateBannerCardAt(rIdx, bIdx, {eyebrow: e.target.value})
                                        }
                                        className="w-full px-2.5 py-1 text-[11px] border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                      />
                                      <input
                                        type="text"
                                        value={b.title || ''}
                                        placeholder="Banner Headline"
                                        onChange={(e) =>
                                          updateBannerCardAt(rIdx, bIdx, {title: e.target.value})
                                        }
                                        className="w-full px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                      />
                                      <input
                                        type="text"
                                        value={b.subtitle || ''}
                                        placeholder="Banner Subtitle"
                                        onChange={(e) =>
                                          updateBannerCardAt(rIdx, bIdx, {subtitle: e.target.value})
                                        }
                                        className="w-full px-2.5 py-1 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                      />
                                      <div className="grid grid-cols-2 gap-1.5">
                                        <input
                                          type="text"
                                          value={b.ctaLabel || ''}
                                          placeholder="Button Text"
                                          onChange={(e) =>
                                            updateBannerCardAt(rIdx, bIdx, {ctaLabel: e.target.value})
                                          }
                                          className="w-full px-2 py-1 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                        />
                                        <input
                                          type="text"
                                          value={b.targetCategory || ''}
                                          placeholder="Target slug or /url"
                                          onChange={(e) =>
                                            updateBannerCardAt(rIdx, bIdx, {
                                              targetCategory: e.target.value,
                                            })
                                          }
                                          className="w-full px-2 py-1 text-[11px] font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                        />
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3D: 100 Top Menu Styles, 100 Side Menu Styles + Desktop Toggle & Drag-Drop Builder */}
        {activeTab === 'menu' && settings && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                  100 Menu Styles, 100 Side Menus &amp; Drag-Drop Builder
                </h1>
                <p className="text-sm text-[#6B5E52]">
                  Choose from 15 Header Layouts, 100 Top Navigation Menu Styles, 100 Desktop Side Menu Styles (with Desktop ON/OFF switch), drag-and-drop or delete links, and embed interactive CTA Buttons or Shortcodes.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('homepage')}
                  className="px-4 py-2.5 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC48C] hover:bg-[#F3ECE1] rounded-md cursor-pointer"
                >
                  Open 200 Industry Theme Shifts
                </button>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => handleSaveSettings(settings)}
                  className="px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
                >
                  {savingSettings ? 'Saving Menu...' : 'Save Navigation & Styles'}
                </button>
              </div>
            </div>

            {/* 100 Switchable Top Navigation Menu Styles */}
            {(() => {
              const activeMenuPreset = getMenuStylePreset(settings.menuStyleId);
              const q = menuStyleSearch.trim().toLowerCase();
              const filteredMenuStyles = MENU_STYLES_100.filter((m) => {
                const matchArch =
                  menuStyleArchFilter === 'all' || m.archetype.key === menuStyleArchFilter;
                const matchSearch =
                  !q ||
                  m.name.toLowerCase().includes(q) ||
                  m.code.toLowerCase().includes(q) ||
                  m.palette.name.toLowerCase().includes(q);
                return matchArch && matchSearch;
              });
              return (
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2.5">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                        100 Top Navigation Menu Styles
                      </h2>
                      <p className="text-xs text-[#6B5E52]">
                        Active Top Menu Style:{' '}
                        <strong className="text-[#7A241D]">{activeMenuPreset.name}</strong>
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#6B5E52]">
                      {filteredMenuStyles.length} / 100 styles
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={menuStyleSearch}
                      onChange={(e) => setMenuStyleSearch(e.target.value)}
                      placeholder="Search 100 menu styles (e.g. Capsule, Obsidian, Underline, Crimson)..."
                      className="flex-1 min-w-[220px] px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] text-xs"
                    />
                    <select
                      value={menuStyleArchFilter}
                      onChange={(e) => setMenuStyleArchFilter(e.target.value)}
                      className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] text-xs"
                    >
                      <option value="all">All 10 Menu Archetypes</option>
                      {MENU_ARCHETYPES_10.map((a) => (
                        <option key={a.key} value={a.key}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                    {filteredMenuStyles.map((style) => {
                      const isSel = Number(settings.menuStyleId || 1) === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => setSettings({...settings, menuStyleId: style.id})}
                          className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                            isSel
                              ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 bg-[#FFFDF8]'
                              : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#B58938]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono-tabular text-[10px] font-bold text-[#6B5E52]">
                              {style.code}
                            </span>
                            {isSel && (
                              <span className="px-1.5 py-0.5 rounded bg-[#7A241D] text-white text-[9px] font-bold">
                                Active
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-[#1F1A16] text-[11px] leading-snug">
                            {style.archetype.name} · {style.palette.name}
                          </p>
                          {/* Mini Nav Strip Preview */}
                          <div
                            className="w-full px-2 py-1.5 rounded flex items-center gap-1.5 border"
                            style={{
                              backgroundColor: style.barBgColor,
                              borderColor: style.borderColor,
                              color: style.textColor,
                            }}
                          >
                            <span
                              className="px-1.5 py-0.5 rounded text-[9px] font-bold"
                              style={{
                                backgroundColor: style.activeBgColor,
                                color: style.activeTextColor,
                              }}
                            >
                              Shop
                            </span>
                            <span className="text-[9px] opacity-85">Deals</span>
                            <span className="text-[9px] opacity-85 ml-auto">Shape: {style.archetype.linkShape}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Desktop Side Menu ON/OFF Switch & 100 Side Menu Styles */}
            {(() => {
              const activeSidePreset = getSideMenuStylePreset(settings.sideMenuStyleId);
              const q = sideMenuStyleSearch.trim().toLowerCase();
              const filteredSideStyles = SIDE_MENU_STYLES_100.filter((s) => {
                const matchArch =
                  sideMenuArchFilter === 'all' || s.archetype.key === sideMenuArchFilter;
                const matchSearch =
                  !q ||
                  s.name.toLowerCase().includes(q) ||
                  s.code.toLowerCase().includes(q) ||
                  s.palette.name.toLowerCase().includes(q);
                return matchArch && matchSearch;
              });
              const desktopEnabled = Boolean(settings.desktopSideMenuEnabled);
              const dockSide = settings.desktopSideMenuPosition || 'left';

              return (
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                        100 Side Menu Styles &amp; Desktop Sidebar ON / OFF Toggle
                      </h2>
                      <p className="text-xs text-[#6B5E52]">
                        Switch a sticky collapsible Side Menu ON or OFF on Desktop screens, dock it Left or Right, and pick any of 100 Side Menu Styles (also styles mobile drawer).
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            desktopSideMenuEnabled: !desktopEnabled,
                          })
                        }
                        className={`px-4 py-2 rounded-lg font-bold border cursor-pointer transition-colors ${
                          desktopEnabled
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-[#FAF7F2] text-[#4A3F35] border-[#CDBEAA]'
                        }`}
                      >
                        Desktop Side Menu: {desktopEnabled ? 'ON (Visible)' : 'OFF (Hidden)'}
                      </button>
                      <select
                        value={dockSide}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            desktopSideMenuPosition: e.target.value === 'right' ? 'right' : 'left',
                          })
                        }
                        className="px-3 py-2 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] font-semibold"
                      >
                        <option value="left">Dock Left Side</option>
                        <option value="right">Dock Right Side</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[#6B5E52]">
                      Active Side Menu Style:{' '}
                      <strong className="text-[#7A241D]">{activeSidePreset.name}</strong>
                    </p>
                    <span className="text-[11px] font-semibold text-[#6B5E52]">
                      {filteredSideStyles.length} / 100 styles
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={sideMenuStyleSearch}
                      onChange={(e) => setSideMenuStyleSearch(e.target.value)}
                      placeholder="Search 100 side menu styles (e.g. Floating, Accent Spine, Dark, Emerald)..."
                      className="flex-1 min-w-[220px] px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] text-xs"
                    />
                    <select
                      value={sideMenuArchFilter}
                      onChange={(e) => setSideMenuArchFilter(e.target.value)}
                      className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] text-xs"
                    >
                      <option value="all">All 10 Side Rail Archetypes</option>
                      {SIDE_MENU_ARCHETYPES_10.map((a) => (
                        <option key={a.key} value={a.key}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                    {filteredSideStyles.map((style) => {
                      const isSel = Number(settings.sideMenuStyleId || 1) === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => setSettings({...settings, sideMenuStyleId: style.id})}
                          className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                            isSel
                              ? 'border-[#7A241D] ring-2 ring-[#7A241D]/25 bg-[#FFFDF8]'
                              : 'border-[#E4D9C8] bg-[#FAF7F2] hover:border-[#B58938]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono-tabular text-[10px] font-bold text-[#6B5E52]">
                              {style.code}
                            </span>
                            {isSel && (
                              <span className="px-1.5 py-0.5 rounded bg-[#7A241D] text-white text-[9px] font-bold">
                                Active
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-[#1F1A16] text-[11px] leading-snug">
                            {style.archetype.name} · {style.palette.name}
                          </p>
                          <div
                            className="p-2 rounded border space-y-1"
                            style={{
                              backgroundColor: style.bgColor,
                              borderColor: style.borderColor,
                              color: style.textColor,
                            }}
                          >
                            <div
                              className={`px-2 py-0.5 text-[9px] font-bold ${style.archetype.itemRadius}`}
                              style={{
                                backgroundColor: style.activeBgColor,
                                color: style.activeTextColor,
                              }}
                            >
                              Active Category
                            </div>
                            <div className="px-2 py-0.5 text-[9px] opacity-80">
                              Side Item · {style.archetype.defaultWidthPx}px
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* 15 Switchable E-Commerce Header Structural Layouts */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <div className="border-b border-[#F3ECE1] pb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                    Switch Storefront Header Structural Layout (15 Presets)
                  </h2>
                  <p className="text-xs text-[#6B5E52]">
                    Active Header Layout:{' '}
                    <strong className="text-[#7A241D]">
                      {ECOMMERCE_MENU_PRESETS.find((p) => p.id === (settings.headerPreset || 'sanctum_classic'))?.name || 'Sanctum Classic Centered'}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {ECOMMERCE_MENU_PRESETS.map((preset) => {
                  const isSelected = (settings.headerPreset || 'sanctum_classic') === preset.id;
                  return (
                    <div
                      key={preset.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'border-[#7A241D] bg-[#FAF7F2] shadow-xs'
                          : 'border-[#E4D9C8] bg-white hover:border-[#B58938]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-display text-base font-semibold text-[#1F1A16]">
                            {preset.name}
                          </p>
                          {isSelected && (
                            <span className="px-2 py-0.5 rounded bg-[#7A241D] text-white text-[10px] font-bold shrink-0">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-semibold text-[#9A6F26]">
                          Style: {preset.inspiredBy}
                        </p>
                        <p className="text-[11px] text-[#4A3F35] leading-relaxed">
                          {preset.description}
                        </p>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {preset.displayFeatures.map((feat) => (
                            <span
                              key={feat}
                              className="px-1.5 py-0.5 rounded bg-[#F3ECE1] text-[#4A3F35] text-[10px]"
                            >
                              {feat}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              headerPreset: preset.id as EcommerceMenuPresetId,
                            })
                          }
                          className={`flex-1 py-1.5 rounded font-semibold cursor-pointer ${
                            isSelected
                              ? 'bg-[#7A241D] text-white'
                              : 'bg-[#FAF7F2] border border-[#CDBEAA] text-[#1F1A16] hover:border-[#7A241D]'
                          }`}
                        >
                          {isSelected ? 'Selected Header Layout' : 'Use This Header Layout'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <AjaxCartButton100Studio
              settings={settings}
              setSettings={setSettings}
              onSaveSettings={handleSaveSettings}
              savingSettings={savingSettings}
            />

            {/* Add New Menu Link, CTA Button, or Interactive Shortcode */}
            <form
              onSubmit={handleAddMenuItem}
              className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2.5">
                <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                  Create Menu Item (Standard Link, CTA Button, or Live Shortcode)
                </h2>
                <div className="inline-flex rounded-lg border border-[#E4D9C8] overflow-hidden bg-[#FAF7F2] text-xs font-semibold">
                  {(
                    [
                      ['link', 'Standard Link'],
                      ['button', 'CTA Button'],
                      ['shortcode', 'Shortcode Widget'],
                    ] as Array<[MenuItemKind, string]>
                  ).map(([kindKey, kindLabel]) => (
                    <button
                      key={kindKey}
                      type="button"
                      onClick={() => setNewMenuKind(kindKey)}
                      className={`px-3 py-1.5 cursor-pointer ${
                        newMenuKind === kindKey
                          ? 'bg-[#7A241D] text-white'
                          : 'text-[#4A3F35] hover:bg-[#F3ECE1]'
                      }`}
                    >
                      {kindLabel}
                    </button>
                  ))}
                </div>
              </div>

              {newMenuKind === 'shortcode' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div className="md:col-span-3">
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        Admin Label (Optional)
                      </label>
                      <input
                        type="text"
                        value={newMenuLabel}
                        onChange={(e) => setNewMenuLabel(e.target.value)}
                        placeholder="e.g. Live Cart Pill"
                        className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                    <div className="md:col-span-7">
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        Shortcode Expression *
                      </label>
                      <input
                        required
                        type="text"
                        value={newMenuShortcode}
                        onChange={(e) => setNewMenuShortcode(e.target.value)}
                        placeholder='[cart_count label="Bag"]'
                        className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <button
                        type="submit"
                        className="w-full px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer"
                      >
                        + Add Shortcode
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 items-center">
                    <span className="text-[11px] font-semibold text-[#6B5E52] mr-1">
                      1-Click Shortcodes:
                    </span>
                    {MENU_SHORTCODE_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.code}
                        type="button"
                        onClick={() => {
                          setNewMenuShortcode(tpl.code);
                          if (!newMenuLabel.trim()) setNewMenuLabel(tpl.label);
                        }}
                        title={tpl.desc}
                        className="px-2.5 py-1 rounded-md bg-[#FAF7F2] border border-[#CDBEAA] hover:border-[#7A241D] text-[11px] font-medium text-[#1F1A16] cursor-pointer"
                      >
                        + {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div className="md:col-span-3">
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        {newMenuKind === 'button' ? 'Button Text *' : 'Menu Label *'}
                      </label>
                      <input
                        required
                        type="text"
                        value={newMenuLabel}
                        onChange={(e) => setNewMenuLabel(e.target.value)}
                        placeholder={
                          newMenuKind === 'button' ? 'e.g. Book Consultation' : 'e.g. Temple Blog / Offers'
                        }
                        className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                        Link Target Type
                      </label>
                      <select
                        value={newMenuType}
                        onChange={(e) => setNewMenuType(e.target.value as MenuLinkType)}
                        className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      >
                        <option value="category">Category Page</option>
                        <option value="page">CMS Page / Post</option>
                        <option value="external">External Website Link (https://)</option>
                        <option value="home">Home Page</option>
                        <option value="track">Track Order</option>
                        <option value="about">About Us</option>
                        <option value="contact">Contact Us</option>
                        <option value="policies">Policies &amp; Terms</option>
                        <option value="account">Customer Account</option>
                        <option value="admin">Admin Panel</option>
                      </select>
                    </div>

                    {newMenuType === 'category' && (
                      <div className="md:col-span-4">
                        <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                          Target Category
                        </label>
                        <select
                          value={newMenuCatSlug}
                          onChange={(e) => setNewMenuCatSlug(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        >
                          <option value="all">All Products Page</option>
                          {settings.homepage.categories.map((cat) => (
                            <option key={cat.id} value={cat.slug}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {newMenuType === 'page' && (
                      <div className="md:col-span-4">
                        <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                          Target CMS Page / Post
                        </label>
                        <select
                          value={newMenuPageSlug || cmsPages[0]?.slug || ''}
                          onChange={(e) => setNewMenuPageSlug(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        >
                          {cmsPages.length === 0 ? (
                            <option value="">No CMS pages yet (create in Pages &amp; Blog)</option>
                          ) : (
                            cmsPages.map((pg) => (
                              <option key={pg.id} value={pg.slug}>
                                [{pg.type.toUpperCase()}] {pg.title}
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                    )}

                    {newMenuType === 'external' && (
                      <div className="md:col-span-4">
                        <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                          External URL (https://...) *
                        </label>
                        <input
                          required
                          type="url"
                          value={newMenuExtUrl}
                          onChange={(e) => setNewMenuExtUrl(e.target.value)}
                          placeholder="https://example.com"
                          className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                    )}

                    <div className="md:col-span-2 flex items-center gap-2">
                      <button
                        type="submit"
                        className="w-full px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer"
                      >
                        {newMenuKind === 'button' ? '+ Add CTA Button' : '+ Add Link'}
                      </button>
                    </div>
                  </div>

                  {newMenuKind === 'button' && (
                    <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] text-xs">
                      <span className="font-semibold text-[#7A241D]">CTA Button Style:</span>
                      <select
                        value={newMenuButtonVariant}
                        onChange={(e) =>
                          setNewMenuButtonVariant(
                            e.target.value as 'solid' | 'outline' | 'pill',
                          )
                        }
                        className="px-2.5 py-1 rounded border border-[#E4D9C8] bg-white"
                      >
                        <option value="pill">Rounded Pill</option>
                        <option value="solid">Solid Rectangular</option>
                        <option value="outline">Outlined Button</option>
                      </select>
                      <label className="inline-flex items-center gap-1.5">
                        <span>BG:</span>
                        <input
                          type="color"
                          value={newMenuButtonBg}
                          onChange={(e) => setNewMenuButtonBg(e.target.value)}
                          className="w-6 h-5 cursor-pointer"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <span>Text:</span>
                        <input
                          type="color"
                          value={newMenuButtonText}
                          onChange={(e) => setNewMenuButtonText(e.target.value)}
                          className="w-6 h-5 cursor-pointer"
                        />
                      </label>
                    </div>
                  )}

                  {newMenuType === 'external' && (
                    <label className="inline-flex items-center gap-2 text-xs text-[#4A3F35] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newMenuNewTab}
                        onChange={(e) => setNewMenuNewTab(e.target.checked)}
                        className="accent-[#7A241D]"
                      />
                      <span>Open external link in new browser tab</span>
                    </label>
                  )}
                </div>
              )}
            </form>

            {/* Existing Menu Items Editor with Drag & Drop, Delete, Button Style & Shortcodes */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2.5">
                <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                  Navigation Items ({settings.menu.length}) — Drag to Reorder, Delete, CTA Buttons &amp; Shortcodes
                </h2>
                <span className="text-[11px] text-[#6B5E52]">
                  Drag any card by the handle to reorder top menu &amp; side menu links
                </span>
              </div>

              {settings.menu.length === 0 && (
                <div className="p-6 rounded-xl bg-[#FAF7F2] border border-dashed border-[#CDBEAA] text-center text-xs text-[#6B5E52]">
                  No menu items yet. Add a Link, CTA Button, or Shortcode using the builder above.
                </div>
              )}

              <div className="space-y-4">
                {settings.menu.map((item, idx) => {
                  const subList: MenuSubItemConfig[] = item.children || [];
                  const itemKind: MenuItemKind = item.itemKind || 'link';
                  const isDropTarget = dragOverMenuIdx === idx && dragMenuIdx !== idx;
                  return (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDragMenuIdx(idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverMenuIdx !== idx) setDragOverMenuIdx(idx);
                      }}
                      onDragLeave={() => {
                        if (dragOverMenuIdx === idx) setDragOverMenuIdx(null);
                      }}
                      onDragEnd={() => {
                        setDragMenuIdx(null);
                        setDragOverMenuIdx(null);
                      }}
                      onDrop={() => {
                        if (dragMenuIdx !== null && dragMenuIdx !== idx) {
                          const next = [...settings.menu];
                          const [moved] = next.splice(dragMenuIdx, 1);
                          next.splice(idx, 0, moved);
                          setSettings({...settings, menu: next});
                        }
                        setDragMenuIdx(null);
                        setDragOverMenuIdx(null);
                      }}
                      className={`p-4 rounded-xl bg-[#FAF7F2] border-2 space-y-3 transition-all ${
                        isDropTarget
                          ? 'border-[#7A241D] ring-2 ring-[#7A241D]/20'
                          : dragMenuIdx === idx
                            ? 'border-dashed border-[#B58938] opacity-75'
                            : 'border-[#E4D9C8]'
                      }`}
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                        <div className="lg:col-span-3">
                          <label className="block text-[11px] font-semibold text-[#6B5E52] mb-1">
                            Display Label
                          </label>
                          <div className="flex items-center gap-2">
                            <span title="Drag to reorder" className="cursor-grab active:cursor-grabbing shrink-0">
                              <GripVertical className="w-4 h-4 text-[#6B5E52]" />
                            </span>
                            <span className="w-7 h-7 rounded border border-[#E4D9C8] bg-white flex items-center justify-center shrink-0">
                              <MenuIconGraphic
                                iconKey={item.iconKey}
                                iconUrl={item.iconUrl}
                                className="w-4 h-4"
                              />
                            </span>
                            <input
                              type="text"
                              value={item.label}
                              onChange={(e) => {
                                const next = [...settings.menu];
                                next[idx] = {...item, label: e.target.value};
                                setSettings({...settings, menu: next});
                              }}
                              className="w-full px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] rounded bg-white"
                            />
                          </div>
                        </div>

                        <div className="lg:col-span-2">
                          <label className="block text-[11px] font-semibold text-[#6B5E52] mb-1">
                            Item Type
                          </label>
                          <select
                            value={itemKind}
                            onChange={(e) => {
                              const nextKind = e.target.value as MenuItemKind;
                              const next = [...settings.menu];
                              next[idx] = {
                                ...item,
                                itemKind: nextKind,
                                shortcode:
                                  nextKind === 'shortcode'
                                    ? item.shortcode || '[cart_count label="Bag"]'
                                    : item.shortcode,
                                buttonBgColor:
                                  nextKind === 'button'
                                    ? item.buttonBgColor || '#7A241D'
                                    : item.buttonBgColor,
                                buttonTextColor:
                                  nextKind === 'button'
                                    ? item.buttonTextColor || '#FFFFFF'
                                    : item.buttonTextColor,
                                buttonVariant:
                                  nextKind === 'button'
                                    ? item.buttonVariant || 'pill'
                                    : item.buttonVariant,
                              };
                              setSettings({...settings, menu: next});
                            }}
                            className="w-full px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] rounded bg-white"
                          >
                            <option value="link">Standard Link</option>
                            <option value="button">CTA Button</option>
                            <option value="shortcode">Shortcode</option>
                          </select>
                        </div>

                        <div className="lg:col-span-2">
                          <div className="flex items-end gap-1">
                            <div className="flex-1 min-w-0">
                              <SacredIconPicker
                                label="Icon"
                                value={item.iconKey || 'none'}
                                onChange={(k) => {
                                  const next = [...settings.menu];
                                  next[idx] = {...item, iconKey: k};
                                  setSettings({...settings, menu: next});
                                }}
                              />
                            </div>
                            <label
                              title="Upload custom small icon/logo"
                              className="px-2 py-1.5 text-[10px] font-semibold bg-white border border-[#CDBEAA] rounded cursor-pointer shrink-0"
                            >
                              {uploadingTarget === `menu-icon-${item.id}` ? '...' : 'Img'}
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) =>
                                  handleCmsImageUpload(`menu-icon-${item.id}`, e, (url) => {
                                    setSettings((prev) => {
                                      if (!prev) return prev;
                                      const next = [...prev.menu];
                                      next[idx] = {...next[idx], iconUrl: url};
                                      return {...prev, menu: next};
                                    });
                                  })
                                }
                                className="sr-only"
                              />
                            </label>
                          </div>
                        </div>

                        {itemKind === 'shortcode' ? (
                          <div className="lg:col-span-3">
                            <label className="block text-[11px] font-semibold text-[#7A241D] mb-1">
                              Shortcode Code
                            </label>
                            <input
                              type="text"
                              value={item.shortcode || ''}
                              onChange={(e) => {
                                const next = [...settings.menu];
                                next[idx] = {...item, shortcode: e.target.value};
                                setSettings({...settings, menu: next});
                              }}
                              placeholder='[cart_count label="Bag"]'
                              className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-[#DFC48C] rounded bg-white"
                            />
                          </div>
                        ) : (
                          <div className="lg:col-span-3 grid grid-cols-2 gap-1.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#6B5E52] mb-1">
                                Target Type
                              </label>
                              <select
                                value={item.linkType}
                                onChange={(e) => {
                                  const nextType = e.target.value as MenuLinkType;
                                  const next = [...settings.menu];
                                  next[idx] = {
                                    ...item,
                                    linkType: nextType,
                                    categorySlug:
                                      nextType === 'category'
                                        ? item.categorySlug || 'all'
                                        : undefined,
                                    pageSlug:
                                      nextType === 'page'
                                        ? item.pageSlug || cmsPages[0]?.slug || ''
                                        : undefined,
                                    externalUrl:
                                      nextType === 'external'
                                        ? item.externalUrl || 'https://'
                                        : undefined,
                                  };
                                  setSettings({...settings, menu: next});
                                }}
                                className="w-full px-2 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                              >
                                <option value="home">Home</option>
                                <option value="category">Category</option>
                                <option value="page">CMS Page</option>
                                <option value="external">External URL</option>
                                <option value="track">Track Order</option>
                                <option value="about">About Us</option>
                                <option value="contact">Contact Us</option>
                                <option value="policies">Policies</option>
                                <option value="account">Account</option>
                                <option value="admin">Admin</option>
                              </select>
                            </div>
                            <div>
                              {item.linkType === 'category' ? (
                                <>
                                  <label className="block text-[11px] font-semibold text-[#6B5E52] mb-1">
                                    Category
                                  </label>
                                  <select
                                    value={item.categorySlug || 'all'}
                                    onChange={(e) => {
                                      const next = [...settings.menu];
                                      next[idx] = {...item, categorySlug: e.target.value};
                                      setSettings({...settings, menu: next});
                                    }}
                                    className="w-full px-2 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                                  >
                                    <option value="all">All Categories</option>
                                    {settings.homepage.categories.map((cat) => (
                                      <option key={cat.id} value={cat.slug}>
                                        {cat.name}
                                      </option>
                                    ))}
                                  </select>
                                </>
                              ) : item.linkType === 'page' ? (
                                <>
                                  <label className="block text-[11px] font-semibold text-[#6B5E52] mb-1">
                                    CMS Slug
                                  </label>
                                  <select
                                    value={item.pageSlug || ''}
                                    onChange={(e) => {
                                      const next = [...settings.menu];
                                      next[idx] = {...item, pageSlug: e.target.value};
                                      setSettings({...settings, menu: next});
                                    }}
                                    className="w-full px-2 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                                  >
                                    <option value="">Select Page</option>
                                    {cmsPages.map((pg) => (
                                      <option key={pg.id} value={pg.slug}>
                                        {pg.title}
                                      </option>
                                    ))}
                                  </select>
                                </>
                              ) : item.linkType === 'external' ? (
                                <>
                                  <label className="block text-[11px] font-semibold text-[#6B5E52] mb-1">
                                    URL
                                  </label>
                                  <input
                                    type="url"
                                    value={item.externalUrl || ''}
                                    onChange={(e) => {
                                      const next = [...settings.menu];
                                      next[idx] = {...item, externalUrl: e.target.value};
                                      setSettings({...settings, menu: next});
                                    }}
                                    placeholder="https://..."
                                    className="w-full px-2 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                                  />
                                </>
                              ) : (
                                <div className="text-[11px] text-[#6B5E52] pt-6 truncate">
                                  /{item.linkType}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="lg:col-span-2 flex items-center justify-end gap-1.5 pt-3 lg:pt-4">
                          <label className="inline-flex items-center gap-1 text-[11px] text-[#4A3F35] mr-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.enabled !== false}
                              onChange={(e) => {
                                const next = [...settings.menu];
                                next[idx] = {...item, enabled: e.target.checked};
                                setSettings({...settings, menu: next});
                              }}
                              className="accent-[#7A241D]"
                            />
                            <span>Show</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => moveMenuItem(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded border border-[#E4D9C8] bg-white disabled:opacity-40 cursor-pointer"
                            aria-label="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveMenuItem(idx, 1)}
                            disabled={idx === settings.menu.length - 1}
                            className="p-1.5 rounded border border-[#E4D9C8] bg-white disabled:opacity-40 cursor-pointer"
                            aria-label="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSettings({
                                ...settings,
                                menu: settings.menu.filter((_, i) => i !== idx),
                              })
                            }
                            className="px-2 py-1.5 rounded border border-[#E4D9C8] bg-white text-[#7A241D] hover:bg-[#7A241D] hover:text-white inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                            aria-label="Delete menu item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      {/* CTA Button or Shortcode Quick Settings Strip */}
                      {itemKind === 'button' && (
                        <div className="flex flex-wrap items-center gap-3 px-3 py-2 rounded-lg bg-white border border-[#E4D9C8] text-xs">
                          <span className="font-semibold text-[#7A241D]">Button Appearance:</span>
                          <select
                            value={item.buttonVariant || 'pill'}
                            onChange={(e) => {
                              const next = [...settings.menu];
                              next[idx] = {
                                ...item,
                                buttonVariant: e.target.value as 'solid' | 'outline' | 'pill',
                              };
                              setSettings({...settings, menu: next});
                            }}
                            className="px-2 py-1 rounded border border-[#E4D9C8] bg-[#FAF7F2]"
                          >
                            <option value="pill">Pill CTA</option>
                            <option value="solid">Solid Block</option>
                            <option value="outline">Outlined CTA</option>
                          </select>
                          <label className="inline-flex items-center gap-1">
                            <span>BG</span>
                            <input
                              type="color"
                              value={item.buttonBgColor || '#7A241D'}
                              onChange={(e) => {
                                const next = [...settings.menu];
                                next[idx] = {...item, buttonBgColor: e.target.value};
                                setSettings({...settings, menu: next});
                              }}
                              className="w-6 h-5 cursor-pointer"
                            />
                          </label>
                          <label className="inline-flex items-center gap-1">
                            <span>Text</span>
                            <input
                              type="color"
                              value={item.buttonTextColor || '#FFFFFF'}
                              onChange={(e) => {
                                const next = [...settings.menu];
                                next[idx] = {...item, buttonTextColor: e.target.value};
                                setSettings({...settings, menu: next});
                              }}
                              className="w-6 h-5 cursor-pointer"
                            />
                          </label>
                        </div>
                      )}

                      {itemKind === 'shortcode' && (
                        <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E4D9C8] text-[11px]">
                          <span className="font-semibold text-[#6B5E52]">Insert template:</span>
                          {MENU_SHORTCODE_TEMPLATES.slice(0, 6).map((tpl) => (
                            <button
                              key={tpl.code}
                              type="button"
                              onClick={() => {
                                const next = [...settings.menu];
                                next[idx] = {...item, shortcode: tpl.code};
                                setSettings({...settings, menu: next});
                              }}
                              className="px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] hover:border-[#7A241D] cursor-pointer"
                            >
                              {tpl.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Sub-Menu Builder for this Parent Item */}
                      <div className="pl-4 sm:pl-6 pt-2 border-t border-[#E4D9C8]/80 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5E52]">
                            Sub-Menu Items ({subList.length})
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                const newSub: MenuSubItemConfig = {
                                  id: `sub-${Date.now().toString().slice(-5)}`,
                                  label: 'Quick Button',
                                  itemKind: 'button',
                                  linkType: 'contact',
                                  buttonVariant: 'pill',
                                  buttonBgColor: '#7A241D',
                                  buttonTextColor: '#FFFFFF',
                                  enabled: true,
                                };
                                const next = [...settings.menu];
                                next[idx] = {...item, children: [...subList, newSub]};
                                setSettings({...settings, menu: next});
                              }}
                              className="text-[11px] font-semibold text-[#9A6F26] hover:underline cursor-pointer"
                            >
                              + Add Sub-Button
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const newSub: MenuSubItemConfig = {
                                  id: `sub-${Date.now().toString().slice(-5)}`,
                                  label: 'New Sub-Link',
                                  itemKind: 'link',
                                  linkType: 'category',
                                  categorySlug:
                                    settings.homepage.categories[0]?.slug || 'all',
                                  iconKey: 'lotus',
                                  enabled: true,
                                };
                                const next = [...settings.menu];
                                next[idx] = {...item, children: [...subList, newSub]};
                                setSettings({...settings, menu: next});
                              }}
                              className="text-[11px] font-semibold text-[#7A241D] hover:underline cursor-pointer"
                            >
                              + Add Sub-Menu Link
                            </button>
                          </div>
                        </div>

                        {subList.map((sub, subIdx) => {
                          const subKind: MenuItemKind = sub.itemKind || 'link';
                          return (
                            <div
                              key={sub.id}
                              className="p-2.5 rounded-lg bg-white border border-[#E4D9C8] grid grid-cols-1 md:grid-cols-12 gap-2 items-center"
                            >
                              <div className="md:col-span-3 flex items-center gap-1.5">
                                <MenuIconGraphic
                                  iconKey={sub.iconKey}
                                  iconUrl={sub.iconUrl}
                                  className="w-3.5 h-3.5 shrink-0"
                                />
                                <input
                                  type="text"
                                  value={sub.label}
                                  onChange={(e) => {
                                    const nextSubs = [...subList];
                                    nextSubs[subIdx] = {...sub, label: e.target.value};
                                    const next = [...settings.menu];
                                    next[idx] = {...item, children: nextSubs};
                                    setSettings({...settings, menu: next});
                                  }}
                                  placeholder="Sub-menu Label"
                                  className="w-full px-2 py-1 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                />
                              </div>
                              <div className="md:col-span-2 flex items-center gap-1">
                                <select
                                  value={subKind}
                                  onChange={(e) => {
                                    const nk = e.target.value as MenuItemKind;
                                    const nextSubs = [...subList];
                                    nextSubs[subIdx] = {
                                      ...sub,
                                      itemKind: nk,
                                      shortcode:
                                        nk === 'shortcode'
                                          ? sub.shortcode || '[promo text="NEW"]'
                                          : sub.shortcode,
                                      buttonBgColor:
                                        nk === 'button'
                                          ? sub.buttonBgColor || '#7A241D'
                                          : sub.buttonBgColor,
                                      buttonTextColor:
                                        nk === 'button'
                                          ? sub.buttonTextColor || '#FFFFFF'
                                          : sub.buttonTextColor,
                                    };
                                    const next = [...settings.menu];
                                    next[idx] = {...item, children: nextSubs};
                                    setSettings({...settings, menu: next});
                                  }}
                                  className="w-full px-1.5 py-1 text-[11px] font-semibold border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                >
                                  <option value="link">Link</option>
                                  <option value="button">Button</option>
                                  <option value="shortcode">Shortcode</option>
                                </select>
                              </div>
                              <div className="md:col-span-2 flex items-center gap-1">
                                <div className="flex-1 min-w-0">
                                  <SacredIconPicker
                                    label=""
                                    value={sub.iconKey || 'none'}
                                    onChange={(k) => {
                                      const nextSubs = [...subList];
                                      nextSubs[subIdx] = {...sub, iconKey: k};
                                      const next = [...settings.menu];
                                      next[idx] = {...item, children: nextSubs};
                                      setSettings({...settings, menu: next});
                                    }}
                                  />
                                </div>
                                <label
                                  title="Upload sub-item icon"
                                  className="px-1.5 py-1 text-[10px] font-semibold bg-[#FAF7F2] border border-[#CDBEAA] rounded cursor-pointer"
                                >
                                  Img
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={(e) =>
                                      handleCmsImageUpload(`sub-icon-${sub.id}`, e, (url) => {
                                        setSettings((prev) => {
                                          if (!prev) return prev;
                                          const next = [...prev.menu];
                                          const subs = [...(next[idx].children || [])];
                                          subs[subIdx] = {...subs[subIdx], iconUrl: url};
                                          next[idx] = {...next[idx], children: subs};
                                          return {...prev, menu: next};
                                        });
                                      })
                                    }
                                    className="sr-only"
                                  />
                                </label>
                              </div>
                              {subKind === 'shortcode' ? (
                                <div className="md:col-span-4">
                                  <input
                                    type="text"
                                    value={sub.shortcode || ''}
                                    onChange={(e) => {
                                      const nextSubs = [...subList];
                                      nextSubs[subIdx] = {...sub, shortcode: e.target.value};
                                      const next = [...settings.menu];
                                      next[idx] = {...item, children: nextSubs};
                                      setSettings({...settings, menu: next});
                                    }}
                                    placeholder='[promo text="OFFER"]'
                                    className="w-full px-2 py-1 text-xs font-mono-tabular border border-[#DFC48C] rounded bg-[#FAF7F2]"
                                  />
                                </div>
                              ) : (
                                <>
                                  <div className="md:col-span-2">
                                    <select
                                      value={sub.linkType}
                                      onChange={(e) => {
                                        const nextSubs = [...subList];
                                        nextSubs[subIdx] = {
                                          ...sub,
                                          linkType: e.target.value as MenuLinkType,
                                        };
                                        const next = [...settings.menu];
                                        next[idx] = {...item, children: nextSubs};
                                        setSettings({...settings, menu: next});
                                      }}
                                      className="w-full px-2 py-1 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                    >
                                      <option value="category">Category Page</option>
                                      <option value="page">CMS Page / Post</option>
                                      <option value="external">External URL</option>
                                      <option value="about">About Us</option>
                                      <option value="contact">Contact Us</option>
                                      <option value="policies">Policies</option>
                                      <option value="track">Track Order</option>
                                      <option value="account">Account</option>
                                    </select>
                                  </div>
                                  <div className="md:col-span-2">
                                    {sub.linkType === 'category' ? (
                                      <select
                                        value={sub.categorySlug || 'all'}
                                        onChange={(e) => {
                                          const nextSubs = [...subList];
                                          nextSubs[subIdx] = {...sub, categorySlug: e.target.value};
                                          const next = [...settings.menu];
                                          next[idx] = {...item, children: nextSubs};
                                          setSettings({...settings, menu: next});
                                        }}
                                        className="w-full px-2 py-1 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                      >
                                        <option value="all">All Categories</option>
                                        {settings.homepage.categories.map((cat) => (
                                          <option key={cat.id} value={cat.slug}>
                                            {cat.name}
                                          </option>
                                        ))}
                                      </select>
                                    ) : sub.linkType === 'page' ? (
                                      <select
                                        value={sub.pageSlug || ''}
                                        onChange={(e) => {
                                          const nextSubs = [...subList];
                                          nextSubs[subIdx] = {...sub, pageSlug: e.target.value};
                                          const next = [...settings.menu];
                                          next[idx] = {...item, children: nextSubs};
                                          setSettings({...settings, menu: next});
                                        }}
                                        className="w-full px-2 py-1 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                      >
                                        <option value="">Select CMS Page</option>
                                        {cmsPages.map((pg) => (
                                          <option key={pg.id} value={pg.slug}>
                                            {pg.title}
                                          </option>
                                        ))}
                                      </select>
                                    ) : sub.linkType === 'external' ? (
                                      <input
                                        type="url"
                                        value={sub.externalUrl || ''}
                                        onChange={(e) => {
                                          const nextSubs = [...subList];
                                          nextSubs[subIdx] = {...sub, externalUrl: e.target.value};
                                          const next = [...settings.menu];
                                          next[idx] = {...item, children: nextSubs};
                                          setSettings({...settings, menu: next});
                                        }}
                                        placeholder="https://..."
                                        className="w-full px-2 py-1 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                      />
                                    ) : (
                                      <span className="text-[11px] text-[#6B5E52]">
                                        /{sub.linkType}
                                      </span>
                                    )}
                                  </div>
                                </>
                              )}
                              <div className="md:col-span-1 flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  disabled={subIdx === 0}
                                  onClick={() => {
                                    const nextSubs = [...subList];
                                    const [m] = nextSubs.splice(subIdx, 1);
                                    nextSubs.splice(subIdx - 1, 0, m);
                                    const next = [...settings.menu];
                                    next[idx] = {...item, children: nextSubs};
                                    setSettings({...settings, menu: next});
                                  }}
                                  className="p-1 text-[#6B5E52] disabled:opacity-35 cursor-pointer"
                                  aria-label="Move sub-item up"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextSubs = subList.filter((_, i) => i !== subIdx);
                                    const next = [...settings.menu];
                                    next[idx] = {...item, children: nextSubs};
                                    setSettings({...settings, menu: next});
                                  }}
                                  aria-label="Remove sub-menu link"
                                  className="p-1 text-[#8C7E70] hover:text-[#7A241D] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Orders, Manual Booking, CSV Import/Export, Invoices & Refunds */}
        {activeTab === 'orders' && (
          <OrdersExtendedManager
            token={token}
            adminRole={adminRole}
            orders={orders}
            products={products}
            settings={settings}
            dispatchingOrderId={dispatchingOrderId}
            onRefresh={() => fetchAdminData(token)}
            onOrderStatusChange={handleOrderStatusChange}
            onDispatchShiprocket={handleDispatchShiprocket}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {/* TAB 5: Website Branding, Currency, Localization, Payment Gateways & Shiprocket */}
        {activeTab === 'payments' && settings && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                  Payment Name, Currency, Gateways &amp; Store Behavior
                </h1>
                <p className="text-sm text-[#6B5E52]">
                  Update your Website Name globally across every page/email/PDF, toggle currencies ON/OFF, pick language &amp; units, and configure gateways.
                </p>
              </div>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => handleSaveSettings(settings)}
                className="px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer shrink-0"
              >
                {savingSettings ? 'Saving...' : 'Save All Settings'}
              </button>
            </div>

            {/* Global Catalog & Geo Behavior (Website Name & Tagline moved to Homepage CMS) */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-2.5">
                <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                  Global Catalog, Site URL (Sitemap.xml) &amp; Geo Behavior
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#6B5E52]">
                    Site: <strong className="text-[#1F1A16]">{settings.websiteName}</strong>
                    {settings.websiteTagline.trim()
                      ? ` · "${settings.websiteTagline.trim()}"`
                      : ' (No tagline)'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('homepage')}
                    className="px-3 py-1.5 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer"
                  >
                    Edit Site Name &amp; Tagline in Home Page Edit
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#4A3F35] mb-1">
                    Canonical Website Base URL (for /sitemap.xml &amp; Google Search Console)
                  </label>
                  <input
                    type="url"
                    value={settings.siteUrl || ''}
                    onChange={(e) => setSettings({...settings, siteUrl: e.target.value})}
                    placeholder="https://yourdomain.com"
                    className="w-full px-3 py-2 font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div className="flex items-end">
                  <a
                    href="/sitemap.xml"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] rounded hover:bg-[#F3ECE1]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Preview Live /sitemap.xml</span>
                  </a>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
                <label className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.geolocationEnabled}
                    onChange={(e) =>
                      setSettings({...settings, geolocationEnabled: e.target.checked})
                    }
                    className="mt-0.5 accent-[#7A241D]"
                  />
                  <span>
                    <strong className="block text-[#1F1A16]">Geolocation Auto-Detect</strong>
                    <span className="text-[#6B5E52]">
                      Auto-fill city, state, country &amp; currency via customer IP / browser location.
                    </span>
                  </span>
                </label>

                <label className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.hideOutOfStock}
                    onChange={(e) =>
                      setSettings({...settings, hideOutOfStock: e.target.checked})
                    }
                    className="mt-0.5 accent-[#7A241D]"
                  />
                  <span>
                    <strong className="block text-[#1F1A16]">Auto-Hide Out-of-Stock Items</strong>
                    <span className="text-[#6B5E52]">
                      Automatically remove 0-stock items from storefront (unless backorders allowed).
                    </span>
                  </span>
                </label>

                <label className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.reviews.enabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        reviews: {...settings.reviews, enabled: e.target.checked},
                      })
                    }
                    className="mt-0.5 accent-[#7A241D]"
                  />
                  <span>
                    <strong className="block text-[#1F1A16]">Enable Product Ratings &amp; Reviews</strong>
                    <span className="text-[#6B5E52]">
                      Quick ON/OFF switch for star ratings &amp; verified buyer reviews across catalog.
                    </span>
                  </span>
                </label>
              </div>
            </div>

            {/* Currency Section + ON/OFF Toggles + Localization Units */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
              <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#9A6F26]" />
                <span>Multi-Currency ON/OFF Control, Exchange Rates &amp; 65+ Languages</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Default Storefront Currency
                  </label>
                  <select
                    value={settings.currency.defaultCurrency}
                    onChange={(e) => {
                      const nextDef = e.target.value as CurrencyCode;
                      const currentEnabled = settings.currency.enabledCurrencies || ['INR'];
                      setSettings({
                        ...settings,
                        currency: {
                          ...settings.currency,
                          defaultCurrency: nextDef,
                          enabledCurrencies: currentEnabled.includes(nextDef)
                            ? currentEnabled
                            : [...currentEnabled, nextDef],
                        },
                      });
                    }}
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  >
                    <option value="INR">INR (₹) — Indian Rupee</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
                {(['USD', 'EUR', 'GBP'] as const).map((code) => (
                  <div key={code}>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      1 INR = ? {code}
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      min="0.0001"
                      value={settings.currency.rates[code] ?? DEFAULT_CURRENCY_CONFIG.rates[code]}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          currency: {
                            ...settings.currency,
                            rates: {
                              ...settings.currency.rates,
                              [code]: Number(e.target.value || DEFAULT_CURRENCY_CONFIG.rates[code]),
                            },
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-sm tabular-nums border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>
                ))}
              </div>

              <div>
                <p className="text-xs font-semibold text-[#4A3F35] mb-2">
                  Toggle Currencies ON / OFF for Storefront Switcher
                </p>
                <div className="flex flex-wrap gap-3 text-xs">
                  {(['INR', 'USD', 'EUR', 'GBP'] as const).map((code) => {
                    const enabledList = settings.currency.enabledCurrencies || ['INR'];
                    const isChecked = enabledList.includes(code);
                    return (
                      <label
                        key={code}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-md border cursor-pointer ${
                          isChecked
                            ? 'bg-[#2E6F40]/10 border-[#2E6F40]/40 text-[#1F1A16] font-semibold'
                            : 'bg-[#FAF7F2] border-[#E4D9C8] text-[#6B5E52]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            let nextList = e.target.checked
                              ? Array.from(new Set([...enabledList, code]))
                              : enabledList.filter((c) => c !== code);
                            if (nextList.length === 0) nextList = [settings.currency.defaultCurrency];
                            setSettings({
                              ...settings,
                              currency: {
                                ...settings.currency,
                                enabledCurrencies: nextList,
                                defaultCurrency: nextList.includes(settings.currency.defaultCurrency)
                                  ? settings.currency.defaultCurrency
                                  : nextList[0],
                              },
                            });
                          }}
                          className="accent-[#7A241D]"
                        />
                        <span>
                          {code} ({isChecked ? 'ON' : 'OFF'})
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-[#F3ECE1]">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Price Decimal Places
                  </label>
                  <select
                    value={settings.currency.decimalPlaces ?? 2}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        currency: {
                          ...settings.currency,
                          decimalPlaces: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  >
                    <option value={0}>0 decimals (₹1,151)</option>
                    <option value={2}>2 decimals (₹1,151.00)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Weight Unit
                  </label>
                  <select
                    value={settings.currency.weightUnit || 'kg'}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        currency: {
                          ...settings.currency,
                          weightUnit: e.target.value as 'kg' | 'lbs',
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  >
                    <option value="kg">Kilograms (kg)</option>
                    <option value="lbs">Pounds (lbs)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Dimension Unit
                  </label>
                  <select
                    value={settings.currency.dimensionUnit || 'cm'}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        currency: {
                          ...settings.currency,
                          dimensionUnit: e.target.value as 'cm' | 'in',
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  >
                    <option value="cm">Centimeters (cm)</option>
                    <option value="in">Inches (in)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Storefront Language ({LOCALIZATION_LANGUAGES.length}+ Supported)
                  </label>
                  <select
                    value={settings.currency.defaultLanguage || 'en'}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        currency: {
                          ...settings.currency,
                          defaultLanguage: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  >
                    {LOCALIZATION_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.name} ({lang.nativeName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Indian Payment Gateways */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#9A6F26]" />
                <span>Indian Payment Gateways</span>
              </h2>
              <p className="text-xs text-[#6B5E52]">
                Enable or disable gateways shown at checkout. Store private API secrets
                (`RAZORPAY_KEY_SECRET`, `CASHFREE_SECRET_KEY`, etc.) safely in server environment
                variables.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {settings.gateways.map((gw, idx) => (
                  <div
                    key={gw.id}
                    className="border border-[#E4D9C8] rounded-lg p-4 bg-[#FAF7F2] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#1F1A16]">{gw.name}</p>
                        <p className="text-xs text-[#6B5E52]">{gw.subtitle}</p>
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={gw.enabled}
                          onChange={(e) => {
                            const next = [...settings.gateways];
                            next[idx] = {...gw, enabled: e.target.checked};
                            setSettings({...settings, gateways: next});
                          }}
                          className="accent-[#7A241D]"
                        />
                        <span>Enabled</span>
                      </label>
                    </div>

                    {!gw.isCod && gw.id !== 'upi_direct' && (
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2">
                          <input
                            type="text"
                            value={gw.publicKeyOrMerchantId}
                            onChange={(e) => {
                              const next = [...settings.gateways];
                              next[idx] = {...gw, publicKeyOrMerchantId: e.target.value};
                              setSettings({...settings, gateways: next});
                            }}
                            placeholder="Public Key ID / Merchant ID"
                            className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                          />
                        </div>
                        <select
                          value={gw.mode}
                          onChange={(e) => {
                            const next = [...settings.gateways];
                            next[idx] = {...gw, mode: e.target.value as 'test' | 'live'};
                            setSettings({...settings, gateways: next});
                          }}
                          className="px-2 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                        >
                          <option value="test">Test</option>
                          <option value="live">Live</option>
                        </select>
                      </div>
                    )}

                    {envSecrets[gw.id] !== undefined && (
                      <p className="text-[11px] text-[#6B5E52]">
                        Server Secret Status:{' '}
                        <span
                          className={
                            envSecrets[gw.id] ? 'text-[#2E6F40] font-semibold' : 'text-[#9A6F26]'
                          }
                        >
                          {envSecrets[gw.id]
                            ? 'Configured in server Secrets'
                            : 'Ready for .env secret when going live'}
                        </span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* BHIM UPI Direct QR & UPI ID Auto-Barcode Configuration */}
            {(() => {
              const upiCfg: UpiDirectConfig = {
                ...DEFAULT_UPI_DIRECT_CONFIG,
                ...(settings.upiDirectConfig || {}),
              };
              const updateUpi = (patch: Partial<UpiDirectConfig>) =>
                setSettings({
                  ...settings,
                  upiDirectConfig: {...upiCfg, ...patch},
                });
              return (
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-3">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                        <QrCode className="w-4 h-4 text-[#7A241D]" />
                        <span>BHIM UPI Direct QR &amp; Auto-Generated Amount Barcode Setup</span>
                      </h2>
                      <p className="text-xs text-[#6B5E52]">
                        Enter your UPI ID &amp; Payee Name to auto-generate a dynamic UPI QR code pre-filled with each order&apos;s exact total amount, or upload a custom QR image. Buyers pay via Paytm, GPay, PhonePe, BHIM or any UPI app and submit their Transaction ID for 24-hour verification.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={savingSettings}
                      onClick={() => void handleSaveSettings(settings)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
                    >
                      Save UPI Setup
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-[#4A3F35] mb-1">
                        Merchant / Store UPI ID (VPA)
                      </label>
                      <input
                        type="text"
                        value={upiCfg.upiId}
                        onChange={(e) => updateUpi({upiId: e.target.value})}
                        placeholder="yourstore@okaxis or 98xxxxxxxx@ybl"
                        className="w-full px-3 py-2 font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#4A3F35] mb-1">
                        UPI Payee / Account Holder Name
                      </label>
                      <input
                        type="text"
                        value={upiCfg.payeeName}
                        onChange={(e) => updateUpi({payeeName: e.target.value})}
                        placeholder={settings.websiteName || 'Store Legal Name'}
                        className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#4A3F35] mb-1">
                        QR Display Mode at Checkout
                      </label>
                      <select
                        value={upiCfg.mode || 'auto_qr'}
                        onChange={(e) =>
                          updateUpi({mode: e.target.value as 'auto_qr' | 'custom_qr'})
                        }
                        className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      >
                        <option value="auto_qr">
                          Auto-Generate Barcode with Exact Order Amount (Recommended)
                        </option>
                        <option value="custom_qr">Use Uploaded Custom Barcode Image</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start text-xs">
                    <div className="md:col-span-8 space-y-3">
                      <div>
                        <label className="block font-semibold text-[#4A3F35] mb-1">
                          Custom UPI QR / Barcode Image URL (Optional Fallback or Override)
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="text"
                            value={upiCfg.customQrImageUrl || ''}
                            onChange={(e) => updateUpi({customQrImageUrl: e.target.value})}
                            placeholder="/uploads/upi-qr.png"
                            className="flex-1 min-w-[200px] px-3 py-2 font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          />
                          <label className="px-3 py-2 font-semibold bg-[#F3ECE1] border border-[#CDBEAA] rounded cursor-pointer">
                            {uploadingTarget === 'upi-qr' ? 'Uploading...' : 'Upload QR'}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={(e) =>
                                void handleCmsImageUpload('upi-qr', e, (url) =>
                                  updateUpi({customQrImageUrl: url}),
                                )
                              }
                              className="sr-only"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              openMediaPicker('image', (url) =>
                                updateUpi({customQrImageUrl: url}),
                              )
                            }
                            className="px-3 py-2 font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] rounded cursor-pointer"
                          >
                            Media Library
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#4A3F35] mb-1">
                          Buyer Payment Instructions Shown Above QR
                        </label>
                        <input
                          type="text"
                          value={upiCfg.instructions || ''}
                          onChange={(e) => updateUpi({instructions: e.target.value})}
                          placeholder="Scan & pay exact order total, then click Next to enter your UTR / Transaction ID."
                          className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                    </div>
                    {upiCfg.customQrImageUrl && (
                      <div className="md:col-span-4">
                        <p className="font-semibold text-[#4A3F35] mb-1">Custom QR Preview</p>
                        <div className="w-36 h-36 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] overflow-hidden p-1.5">
                          <ResilientImage
                            src={upiCfg.customQrImageUrl}
                            alt="Custom BHIM UPI QR"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Shiprocket Backend Pickup Config */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#9A6F26]" />
                  <span>Shiprocket Backend Dispatch &amp; Pickup Configuration</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('shipping_tax')}
                  className="px-3 py-1.5 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer"
                >
                  Edit Storefront Shipping Copy &amp; Category Overrides →
                </button>
              </div>
              <p className="text-xs text-[#6B5E52]">
                Customers on the storefront see &ldquo;Fast &amp; Secure Shipping — National &amp; International&rdquo; and automatically receive the lowest-cost eligible courier rate from your active partners.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Pickup Location Name
                  </label>
                  <input
                    type="text"
                    value={settings.shiprocket.pickupLocation}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        shiprocket: {...settings.shiprocket, pickupLocation: e.target.value},
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Warehouse Origin PIN Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={settings.shiprocket.originPinCode}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        shiprocket: {...settings.shiprocket, originPinCode: e.target.value},
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Default Parcel Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={settings.shiprocket.defaultWeightKg}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        shiprocket: {
                          ...settings.shiprocket,
                          defaultWeightKg: Number(e.target.value || 0.35),
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm tabular-nums border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  />
                </div>
              </div>
              <p className="text-xs text-[#6B5E52]">
                Live Shiprocket API Status:{' '}
                <strong className={envSecrets.shiprocket ? 'text-[#2E6F40]' : 'text-[#9A6F26]'}>
                  {envSecrets.shiprocket
                    ? 'Connected (SHIPROCKET_EMAIL & SHIPROCKET_PASSWORD active)'
                    : 'Zone Estimator Mode (add SHIPROCKET_EMAIL & SHIPROCKET_PASSWORD in Secrets for live AWB creation)'}
                </strong>
              </p>
            </div>
          </div>
        )}

        {/* TAB 6: Email Dispatch & Product Notifications */}
        {activeTab === 'notifications' && settings && (
          <div className="space-y-8">
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                Email Dispatch &amp; Product Notifications
              </h1>
              <p className="text-sm text-[#6B5E52]">
                Configure SMTP order &amp; shipping emails and send restock or new-product
                notifications to subscribers.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Worldwide Email Provider & SMTP Settings + Test Email */}
              <div className="lg:col-span-6 space-y-6">
                {(() => {
                  const selectedProvider = getEmailProviderPreset(
                    settings.email.providerId || 'custom_smtp',
                  );
                  const apiEnvActive = Boolean(
                    (selectedProvider.id === 'resend' && envSecrets.email_resend) ||
                      (selectedProvider.id === 'sendgrid' && envSecrets.email_sendgrid) ||
                      (selectedProvider.id === 'brevo' && envSecrets.email_brevo) ||
                      (selectedProvider.id === 'postmark' && envSecrets.email_postmark) ||
                      (selectedProvider.id === 'mailgun' && envSecrets.email_mailgun) ||
                      (selectedProvider.id === 'mailersend' && envSecrets.email_mailersend) ||
                      (selectedProvider.id === 'zepto_mail' && envSecrets.email_zeptomail) ||
                      (selectedProvider.id === 'zoho_mail' && envSecrets.email_zoho_api) ||
                      (selectedProvider.id === 'custom_rest_api' && envSecrets.email_custom_api),
                  );
                  const transportMode: EmailTransportPreference =
                    settings.email.transportMode === 'api' && selectedProvider.supportsHttpApi
                      ? 'api'
                      : 'smtp';

                  const openReadmeViewer = async () => {
                    setReadmeModalOpen(true);
                    if (readmeContent) return;
                    setLoadingReadme(true);
                    try {
                      const res = await fetch('/api/admin/readme', {
                        headers: token ? {Authorization: `Bearer ${token}`} : undefined,
                        credentials: 'include',
                      });
                      const d = (await res.json()) as {markdown?: string};
                      setReadmeContent(d.markdown || 'README.md not found.');
                    } catch {
                      setReadmeContent('Unable to load README.md.');
                    } finally {
                      setLoadingReadme(false);
                    }
                  };

                  return (
                    <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                            <Mail className="w-4 h-4 text-[#9A6F26]" />
                            <span>SMTP &amp; Worldwide Email Provider Settings</span>
                          </h2>
                          <p className="text-[11px] text-[#6B5E52]">
                            Select any global email provider to auto-fill SMTP host, port, TLS, or
                            Cloud HTTPS REST API (including Zoho Free Mail REST API &amp; ZeptoMail).
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F1A16] cursor-pointer px-2 py-1 rounded border border-[#E4D9C8] bg-[#FAF7F2]">
                            <input
                              type="checkbox"
                              checked={settings.email.enabled !== false}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {...settings.email, enabled: e.target.checked},
                                })
                              }
                              className="accent-[#7A241D]"
                            />
                            <span>{settings.email.enabled !== false ? 'Active' : 'Paused'}</span>
                          </label>
                          <button
                            type="button"
                            onClick={openReadmeViewer}
                            className="px-3 py-1.5 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:bg-[#F3ECE1] rounded cursor-pointer"
                          >
                            README &amp; Env Guide
                          </button>
                          <button
                            type="button"
                            disabled={savingSettings}
                            onClick={() => handleSaveSettings(settings)}
                            className="px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] rounded cursor-pointer"
                          >
                            Save Email
                          </button>
                        </div>
                      </div>

                      {/* Provider Selector Dropdown + Region Variant */}
                      <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#DFC99B] space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className={selectedProvider.hostVariants ? '' : 'sm:col-span-2'}>
                            <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                              Select Worldwide Email Service Provider
                            </label>
                            <select
                              value={selectedProvider.id}
                              onChange={(e) => {
                                const preset = getEmailProviderPreset(e.target.value);
                                const literalUsers = ['apikey', 'resend', 'emailapikey', 'SMTP_Injection'];
                                const currentU = (settings.email.smtpUser || '').trim();
                                const autoUser = literalUsers.includes(preset.defaultSmtpUserHint)
                                  ? preset.defaultSmtpUserHint
                                  : preset.id !== 'custom_smtp' && literalUsers.includes(currentU)
                                    ? ''
                                    : settings.email.smtpUser;
                                setSettings({
                                  ...settings,
                                  email: {
                                    ...settings.email,
                                    providerId: preset.id,
                                    smtpHost:
                                      preset.id === 'custom_smtp'
                                        ? settings.email.smtpHost
                                        : preset.smtpHost,
                                    smtpPort: preset.smtpPort,
                                    securityMode: preset.securityMode,
                                    transportMode:
                                      preset.id === 'custom_rest_api'
                                        ? 'api'
                                        : settings.email.transportMode === 'api' &&
                                            preset.supportsHttpApi
                                          ? 'api'
                                          : 'smtp',
                                    smtpUser: autoUser,
                                  },
                                });
                              }}
                              className="w-full px-3 py-2 text-xs font-semibold border border-[#CDBEAA] rounded bg-white text-[#1F1A16]"
                            >
                              {EMAIL_PROVIDER_GROUPS.map((groupName) => (
                                <optgroup key={groupName} label={groupName}>
                                  {WORLDWIDE_EMAIL_PROVIDERS.filter(
                                    (p) => p.group === groupName,
                                  ).map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.name} ({p.regionLabel})
                                      {p.supportsHttpApi ? ' · SMTP + REST API' : ''}
                                    </option>
                                  ))}
                                </optgroup>
                              ))}
                            </select>
                          </div>

                          {selectedProvider.hostVariants && (
                            <div>
                              <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                                Server Region / Endpoint
                              </label>
                              <select
                                value={settings.email.smtpHost}
                                onChange={(e) => {
                                  const variant = selectedProvider.hostVariants?.find(
                                    (v) => v.host === e.target.value,
                                  );
                                  const hostLower = e.target.value.toLowerCase();
                                  const inferredDc = hostLower.endsWith('.com.au')
                                    ? 'com.au'
                                    : hostLower.endsWith('.eu')
                                      ? 'eu'
                                      : hostLower.endsWith('.jp')
                                        ? 'jp'
                                        : hostLower.endsWith('.com')
                                          ? 'com'
                                          : 'in';
                                  setSettings({
                                    ...settings,
                                    email: {
                                      ...settings.email,
                                      smtpHost: e.target.value,
                                      smtpPort: variant?.port || settings.email.smtpPort,
                                      ...(selectedProvider.id === 'zoho_mail' ||
                                      selectedProvider.id === 'zepto_mail'
                                        ? {apiRegionDc: inferredDc}
                                        : {}),
                                    },
                                  });
                                }}
                                className="w-full px-3 py-2 text-xs border border-[#CDBEAA] rounded bg-white"
                              >
                                {selectedProvider.hostVariants.map((v) => (
                                  <option key={v.host} value={v.host}>
                                    {v.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>

                        {/* Transport Mode & Encryption */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                              Delivery Transport Method
                            </label>
                            <select
                              value={transportMode}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {
                                    ...settings.email,
                                    transportMode: e.target.value as EmailTransportPreference,
                                  },
                                })
                              }
                              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                            >
                              <option value="smtp" disabled={selectedProvider.id === 'custom_rest_api'}>
                                SMTP Relay (Port 465 / 587 / 2525)
                              </option>
                              <option value="api" disabled={!selectedProvider.supportsHttpApi}>
                                {selectedProvider.supportsHttpApi
                                  ? 'Cloud HTTPS REST API (Port 443 · Works Without SMTP)'
                                  : 'Cloud REST API (Not used by this SMTP provider)'}
                              </option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                              TLS / SSL Encryption Mode
                            </label>
                            <select
                              value={settings.email.securityMode || 'auto'}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {
                                    ...settings.email,
                                    securityMode: e.target.value as EmailSecurityMode,
                                  },
                                })
                              }
                              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                            >
                              <option value="auto">Auto (465 = SSL, 587/2525 = STARTTLS)</option>
                              <option value="ssl_tls">SSL / TLS (Direct Implicit TLS · Port 465)</option>
                              <option value="starttls">STARTTLS (Explicit TLS · Port 587 / 2525)</option>
                              <option value="none">No Encryption (Internal Local Relay Only)</option>
                            </select>
                          </div>
                        </div>

                        {transportMode === 'api' &&
                          (selectedProvider.id === 'zoho_mail' ||
                            selectedProvider.id === 'zepto_mail' ||
                            selectedProvider.id === 'custom_rest_api') && (
                            <div className="p-2.5 rounded border border-[#E4D9C8] bg-white grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                              {(selectedProvider.id === 'zoho_mail' ||
                                selectedProvider.id === 'zepto_mail') && (
                                <div>
                                  <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                                    Zoho Cloud Data Center
                                  </label>
                                  <select
                                    value={settings.email.apiRegionDc || 'in'}
                                    onChange={(e) =>
                                      setSettings({
                                        ...settings,
                                        email: {
                                          ...settings.email,
                                          apiRegionDc: e.target.value as
                                            | 'in'
                                            | 'com'
                                            | 'eu'
                                            | 'com.au'
                                            | 'jp',
                                        },
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                  >
                                    <option value="in">India (.in)</option>
                                    <option value="com">United States / Global (.com)</option>
                                    <option value="eu">Europe (.eu)</option>
                                    <option value="com.au">Australia (.com.au)</option>
                                    <option value="jp">Japan (.jp)</option>
                                  </select>
                                </div>
                              )}
                              {selectedProvider.id === 'zoho_mail' && (
                                <div>
                                  <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                                    Zoho Account ID (Optional · Auto-Detected via API)
                                  </label>
                                  <input
                                    type="text"
                                    value={settings.email.zohoAccountId || ''}
                                    onChange={(e) =>
                                      setSettings({
                                        ...settings,
                                        email: {...settings.email, zohoAccountId: e.target.value},
                                      })
                                    }
                                    placeholder="Leave blank to auto-detect or enter Zoho Account ID"
                                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                  />
                                </div>
                              )}
                              {selectedProvider.id === 'custom_rest_api' && (
                                <div className="sm:col-span-2">
                                  <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                                    Cloud REST Mail API HTTPS Endpoint URL (or set CUSTOM_MAIL_API_URL in .env)
                                  </label>
                                  <input
                                    type="url"
                                    value={settings.email.apiEndpointUrl || ''}
                                    onChange={(e) =>
                                      setSettings({
                                        ...settings,
                                        email: {...settings.email, apiEndpointUrl: e.target.value},
                                      })
                                    }
                                    placeholder="https://mailer.yourdomain.com/api/send"
                                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                            From Name
                          </label>
                          <input
                            type="text"
                            value={settings.email.fromName}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                email: {...settings.email, fromName: e.target.value},
                              })
                            }
                            className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                            From Email (Use Verified Domain for DMARC)
                          </label>
                          <input
                            type="email"
                            value={settings.email.fromEmail}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                email: {...settings.email, fromEmail: e.target.value},
                              })
                            }
                            className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                            Reply-To Email (Optional Support Inbox)
                          </label>
                          <input
                            type="email"
                            value={settings.email.replyToEmail || ''}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                email: {...settings.email, replyToEmail: e.target.value},
                              })
                            }
                            placeholder="support@yourdomain.com"
                            className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                            SMTP Host
                          </label>
                          <input
                            type="text"
                            value={settings.email.smtpHost}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                email: {...settings.email, smtpHost: e.target.value},
                              })
                            }
                            placeholder={selectedProvider.smtpHost || 'smtp.yourdomain.com'}
                            className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                            SMTP Port &amp; Username
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="number"
                              value={settings.email.smtpPort}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {...settings.email, smtpPort: Number(e.target.value || 587)},
                                })
                              }
                              className="w-24 px-2.5 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                            />
                            <input
                              type="text"
                              value={settings.email.smtpUser}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {...settings.email, smtpUser: e.target.value},
                                })
                              }
                              placeholder={selectedProvider.defaultSmtpUserHint}
                              className="flex-1 px-2.5 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#F3ECE1] space-y-3 text-xs">
                        <div>
                          <label className="block font-semibold text-[#4A3F35] mb-1">
                            Store Admin Alert Email ID (New Orders, Failed Payments &amp; Abandoned
                            Checkouts)
                          </label>
                          <input
                            type="email"
                            value={settings.email.adminAlertEmail || ''}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                email: {...settings.email, adminAlertEmail: e.target.value},
                              })
                            }
                            placeholder="admin@advityasanatani.in"
                            className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settings.email.sendOrderConfirmation}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {...settings.email, sendOrderConfirmation: e.target.checked},
                                })
                              }
                              className="accent-[#7A241D]"
                            />
                            <span>Customer Order Confirmation</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settings.email.sendDispatchAlert}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {...settings.email, sendDispatchAlert: e.target.checked},
                                })
                              }
                              className="accent-[#7A241D]"
                            />
                            <span>Customer Dispatch / Tracking Email</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settings.email.sendReviewRequestOnDelivery}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {
                                    ...settings.email,
                                    sendReviewRequestOnDelivery: e.target.checked,
                                  },
                                })
                              }
                              className="accent-[#7A241D]"
                            />
                            <span>Verified Review Email on Delivery</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settings.email.notifyAdminOnNewOrder}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {...settings.email, notifyAdminOnNewOrder: e.target.checked},
                                })
                              }
                              className="accent-[#7A241D]"
                            />
                            <span>Alert Admin: New Order</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settings.email.notifyAdminOnPaymentFailed}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {
                                    ...settings.email,
                                    notifyAdminOnPaymentFailed: e.target.checked,
                                  },
                                })
                              }
                              className="accent-[#7A241D]"
                            />
                            <span>Alert Admin: Failed Payment</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settings.email.notifyAdminOnAbandonedCheckout}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  email: {
                                    ...settings.email,
                                    notifyAdminOnAbandonedCheckout: e.target.checked,
                                  },
                                })
                              }
                              className="accent-[#7A241D]"
                            />
                            <span>Alert Admin: Abandoned Checkout</span>
                          </label>
                        </div>
                      </div>

                      {/* Provider Setup Checklist, Env Requirements & Important Notices */}
                      <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5 text-[11px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#1F1A16]">
                            Secret Status ({selectedProvider.name}):{' '}
                            <strong
                              className={
                                envSecrets.smtp || apiEnvActive
                                  ? 'text-[#2E6F40]'
                                  : 'text-[#9A6F26]'
                              }
                            >
                              {apiEnvActive && transportMode === 'api'
                                ? `Live Cloud REST API active`
                                : envSecrets.smtp
                                  ? 'Live SMTP active via SMTP_PASS / API Secret'
                                  : 'Preview Log Mode (configure secret below in .env / Secrets)'}
                            </strong>
                          </span>
                          <a
                            href={selectedProvider.docsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#7A241D] font-semibold hover:underline"
                          >
                            <span>Provider Docs</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>

                        <div className="space-y-1 text-[#4A3F35]">
                          <p className="font-semibold text-[#1F1A16]">
                            Setup Requirements for {selectedProvider.name}:
                          </p>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {selectedProvider.setupInstructions.map((step, sIdx) => (
                              <li key={sIdx}>{step}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-2.5 rounded bg-white border border-[#DFC99B] text-[#4A3F35] space-y-1">
                          <p className="font-semibold text-[#7A241D]">Important Notice:</p>
                          <p>{selectedProvider.importantNotice}</p>
                          <p className="text-[10px] text-[#6B5E52] pt-1">
                            Required env secrets:{' '}
                            <code className="font-mono-tabular">SMTP_PASS</code>
                            {selectedProvider.apiEnvKeys?.length
                              ? ` (or ${selectedProvider.apiEnvKeys.join(' / ')} for HTTPS API)`
                              : ''}
                            {' · '}Always verify SPF, DKIM &amp; DMARC DNS records on your sending
                            domain.{' '}
                            <button
                              type="button"
                              onClick={openReadmeViewer}
                              className="text-[#7A241D] font-semibold hover:underline cursor-pointer"
                            >
                              Read full README.md &amp; .env guide
                            </button>
                          </p>
                        </div>
                      </div>

                      <form
                        onSubmit={handleSendTestEmail}
                        className="pt-3 border-t border-[#F3ECE1] flex gap-2"
                      >
                        <input
                          required
                          type="email"
                          value={testEmailTo}
                          onChange={(e) => setTestEmailTo(e.target.value)}
                          placeholder="Send test email to..."
                          className="flex-1 px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] rounded cursor-pointer whitespace-nowrap"
                        >
                          Send Test
                        </button>
                      </form>
                    </div>
                  );
                })()}

                {/* Full README & Env Requirements Modal */}
                {readmeModalOpen && (
                  <PortalModal
                    onClose={() => setReadmeModalOpen(false)}
                    ariaLabel="README Documentation"
                  >
                    <div className="bg-white border border-[#E4D9C8] rounded-xl max-w-3xl w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl">
                      <div className="px-5 py-3.5 border-b border-[#E4D9C8] flex items-center justify-between gap-3 bg-[#FAF7F2] shrink-0">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                            README — Requirements, .env Guide &amp; Important Notices
                          </h3>
                          <p className="text-[11px] text-[#6B5E52]">
                            Documentation for store operators &amp; developers (synced with{' '}
                            <code className="font-mono-tabular">/README.md</code>)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReadmeModalOpen(false)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1F1A16] border border-[#CDBEAA] bg-white hover:bg-[#F3ECE1] rounded cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Close</span>
                        </button>
                      </div>
                      <div className="p-5 overflow-y-auto text-xs text-[#1F1A16]">
                        {loadingReadme ? (
                          <p className="text-[#6B5E52]">Loading README.md...</p>
                        ) : (
                          <pre className="whitespace-pre-wrap font-mono-tabular leading-relaxed text-[11px] bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg p-4">
                            {readmeContent}
                          </pre>
                        )}
                      </div>
                    </div>
                  </PortalModal>
                )}

                {/* Order Email Templates Editor */}
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
                  <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                    <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                      Automated Order Email Templates
                    </h2>
                    <button
                      type="button"
                      disabled={savingSettings}
                      onClick={() => handleSaveSettings(settings)}
                      className="px-3.5 py-1.5 font-semibold text-white bg-[#7A241D] rounded cursor-pointer"
                    >
                      Save Templates
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[#6B5E52]">
                    <p>
                      Placeholders: <code>{'{{orderNumber}}'}</code> · <code>{'{{statusLabel}}'}</code> ·{' '}
                      <code>{'{{customerName}}'}</code> · <code>{'{{totalAmount}}'}</code> ·{' '}
                      <code>{'{{courierName}}'}</code> · <code>{'{{awbCode}}'}</code> ·{' '}
                      <code>{'{{upiTransactionId}}'}</code> · <code>{'{{websiteName}}'}</code>
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('shortcodes')}
                      className="px-2.5 py-1 rounded border border-[#DFC99B] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#7A241D] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      All Shortcodes &amp; Create Custom →
                    </button>
                  </div>
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {(
                      [
                        ['newOrder', 'New Order Confirmation'],
                        ['pending', 'Pending Payment'],
                        ['onHold', 'Order On Hold'],
                        ['processing', 'Processing Update'],
                        ['shipped', 'Shipped / Dispatched'],
                        ['completed', 'Delivered Confirmation + Review Request'],
                        ['cancelled', 'Order Cancelled'],
                        ['refund', 'Full Refund Confirmation'],
                        ['partialRefund', 'Partial Refund Confirmation'],
                        ['failed', 'Failed Payment / Order'],
                        ['manualEdit', 'Custom / Manual Order Edit'],
                      ] as const
                    ).map(([prefix, title]) => {
                      const subjKey = `${prefix}Subject` as keyof typeof DEFAULT_EMAIL_TEMPLATES;
                      const bodyKey = `${prefix}Body` as keyof typeof DEFAULT_EMAIL_TEMPLATES;
                      const currentTemplates = settings.email.templates || DEFAULT_EMAIL_TEMPLATES;
                      return (
                        <div key={prefix} className="p-3 bg-[#FAF7F2] border border-[#E4D9C8] rounded space-y-2">
                          <p className="font-semibold text-[#1F1A16]">{title}</p>
                          <input
                            type="text"
                            value={currentTemplates[subjKey] ?? DEFAULT_EMAIL_TEMPLATES[subjKey] ?? ''}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                email: {
                                  ...settings.email,
                                  templates: {
                                    ...DEFAULT_EMAIL_TEMPLATES,
                                    ...settings.email.templates,
                                    [subjKey]: e.target.value,
                                  },
                                },
                              })
                            }
                            placeholder="Subject line"
                            className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                          />
                          <textarea
                            rows={2}
                            value={currentTemplates[bodyKey] ?? DEFAULT_EMAIL_TEMPLATES[bodyKey] ?? ''}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                email: {
                                  ...settings.email,
                                  templates: {
                                    ...DEFAULT_EMAIL_TEMPLATES,
                                    ...settings.email.templates,
                                    [bodyKey]: e.target.value,
                                  },
                                },
                              })
                            }
                            placeholder="Email body"
                            className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Email Dispatch Log */}
                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                    Email Dispatch Log ({emailLogs.length})
                  </h2>
                  {emailLogs.length === 0 ? (
                    <p className="text-xs text-[#6B5E52]">
                      Order confirmations, Shiprocket alerts, and product broadcasts appear here.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {emailLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-3 bg-[#FAF7F2] border border-[#E4D9C8] rounded text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#1F1A16] truncate">
                              {log.subject}
                            </span>
                            <span
                              className={
                                log.status === 'sent'
                                  ? 'text-[#2E6F40] font-semibold'
                                  : 'text-[#9A6F26] font-semibold'
                              }
                            >
                              {log.status}
                            </span>
                          </div>
                          <p className="text-[#6B5E52] mt-0.5">
                            To: {log.to} · {log.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Broadcast Product Notification */}
              <div className="lg:col-span-6 space-y-6">
                <form
                  onSubmit={handleBroadcastAlerts}
                  className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4"
                >
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                    <Send className="w-4 h-4 text-[#9A6F26]" />
                    <span>Broadcast Product Notification</span>
                  </h2>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Target Product Subscribers
                    </label>
                    <select
                      value={broadcastProductId}
                      onChange={(e) => setBroadcastProductId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    >
                      <option value="all">
                        All Subscribers ({subscribers.length})
                      </option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Email Subject
                    </label>
                    <input
                      required
                      type="text"
                      value={broadcastSubject}
                      onChange={(e) => setBroadcastSubject(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Message Body
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={broadcastMessage}
                      onChange={(e) => setBroadcastMessage(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full h-10 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
                  >
                    Send Product Notification Email
                  </button>
                </form>

                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                    Subscribed Devotees ({subscribers.length})
                  </h2>
                  {subscribers.length === 0 ? (
                    <p className="text-xs text-[#6B5E52]">
                      Customers who click &ldquo;Notify Me&rdquo; on products appear here.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#F3ECE1] text-xs max-h-56 overflow-y-auto">
                      {subscribers.map((sub) => (
                        <div key={sub.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#1F1A16]">{sub.email}</p>
                            <p className="text-[#6B5E52]">{sub.productName}</p>
                          </div>
                          <span className="text-[#9A6F26] capitalize">{sub.type}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#9A6F26]" />
                    <span>Contact Us Inquiries ({inquiries.length})</span>
                  </h2>
                  {inquiries.length === 0 ? (
                    <p className="text-xs text-[#6B5E52]">
                      Messages sent through the Contact Us page will appear here.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#F3ECE1] text-xs max-h-64 overflow-y-auto">
                      {inquiries.map((inq) => (
                        <div key={inq.id} className="py-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#1F1A16]">
                              {inq.subject} — {inq.name}
                            </span>
                            <span className="text-[11px] text-[#2E6F40]">{inq.emailStatus}</span>
                          </div>
                          <p className="text-[#6B5E52]">
                            {inq.email} {inq.phone ? `· ${inq.phone}` : ''}
                          </p>
                          <p className="text-[#4A3F35]">{inq.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <EmailTemplateBuilderCard
              token={token}
              settings={settings}
              setSettings={setSettings}
              savingSettings={savingSettings}
              onSaveSettings={handleSaveSettings}
              onRefreshAdminData={() => fetchAdminData(token)}
              onFeedback={(msg) => setFeedbackMsg(msg)}
              onError={(msg) => setErrorMsg(msg)}
              onOpenShortcodes={() => setActiveTab('shortcodes')}
            />
          </div>
        )}

        {/* TAB 6A2: Separate SMS Service Providers & Single/All SMS Controls */}
        {activeTab === 'sms' && settings && (
          <SmsManagerTab
            token={token}
            settings={settings}
            setSettings={setSettings}
            saving={savingSettings}
            onSaveSettings={handleSaveSettings}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {/* TAB 6A3: Separate Promotional Email/SMS Campaigns & Canvas Offer Designer */}
        {activeTab === 'promo_campaigns' && settings && (
          <PromoCampaignsTab
            token={token}
            products={products}
            settings={settings}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
            onPagesChanged={() => void fetchAdminData(token)}
          />
        )}

        {/* TAB 6B: All SSO Providers, Custom Portal URLs, Admin & User Access Control, Authenticator 2FA & OTP Email Template */}
        {activeTab === 'security' && settings && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                  SSO Providers, Custom URLs, Roles &amp; 2FA
                </h1>
                <p className="text-sm text-[#6B5E52]">
                  Enable or disable SSO logins (Google, Microsoft, Facebook, WordPress.com, GitHub,
                  Discord, LinkedIn, X/Twitter), customize Admin / Vendor / Customer portal links,
                  and manage multi-role access controls.
                </p>
              </div>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() =>
                  handleSaveSettings({
                    ...settings,
                    auth: {
                      ...settings.auth,
                      allowedAdminEmails: allowedAdminEmailsText
                        .split(/[,\n]+/)
                        .map((v) => v.trim().toLowerCase())
                        .filter(Boolean),
                    },
                  })
                }
                className="px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer shrink-0"
              >
                {savingSettings ? 'Saving Security...' : 'Save Security Settings'}
              </button>
            </div>

            {/* Section 0: Custom Admin, Vendor & Customer Login URL Slugs */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2.5">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#9A6F26]" />
                    <span>Custom Portal URL Slugs (Admin, Vendor &amp; Customer)</span>
                  </h2>
                  <p className="text-xs text-[#6B5E52]">
                    Rename your Admin login URL from <code className="font-mono-tabular">/login-admin</code> to any custom path, plus set dedicated links for the Vendor Portal and Customer Account.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-1.5">
                  <label className="block font-semibold text-[#1F1A16]">
                    Admin Login URL Slug *
                  </label>
                  <div className="flex items-center bg-white border border-[#E4D9C8] rounded overflow-hidden">
                    <span className="px-2.5 py-2 bg-[#F3ECE1] text-[#6B5E52] font-mono-tabular text-[11px] border-r border-[#E4D9C8]">
                      /
                    </span>
                    <input
                      type="text"
                      value={settings.auth.adminLoginPath ?? DEFAULT_PORTAL_PATHS.adminLoginPath}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          auth: {
                            ...settings.auth,
                            adminLoginPath: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''),
                          },
                        })
                      }
                      placeholder="login-admin"
                      className="flex-1 px-2.5 py-2 text-xs font-mono-tabular bg-white focus:outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-[#6B5E52]">
                    Live URL:{' '}
                    <code className="font-mono-tabular text-[#7A241D]">
                      /{settings.auth.adminLoginPath || DEFAULT_PORTAL_PATHS.adminLoginPath}
                    </code>
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-1.5">
                  <label className="block font-semibold text-[#1F1A16]">
                    Vendor / Seller Portal URL Slug *
                  </label>
                  <div className="flex items-center bg-white border border-[#E4D9C8] rounded overflow-hidden">
                    <span className="px-2.5 py-2 bg-[#F3ECE1] text-[#6B5E52] font-mono-tabular text-[11px] border-r border-[#E4D9C8]">
                      /
                    </span>
                    <input
                      type="text"
                      value={settings.auth.vendorPortalPath ?? DEFAULT_PORTAL_PATHS.vendorPortalPath}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          auth: {
                            ...settings.auth,
                            vendorPortalPath: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''),
                          },
                        })
                      }
                      placeholder="seller-portal"
                      className="flex-1 px-2.5 py-2 text-xs font-mono-tabular bg-white focus:outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-[#6B5E52]">
                    Live URL:{' '}
                    <code className="font-mono-tabular text-[#7A241D]">
                      /{settings.auth.vendorPortalPath || DEFAULT_PORTAL_PATHS.vendorPortalPath}
                    </code>
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-1.5">
                  <label className="block font-semibold text-[#1F1A16]">
                    Customer Login / Account URL Slug *
                  </label>
                  <div className="flex items-center bg-white border border-[#E4D9C8] rounded overflow-hidden">
                    <span className="px-2.5 py-2 bg-[#F3ECE1] text-[#6B5E52] font-mono-tabular text-[11px] border-r border-[#E4D9C8]">
                      /
                    </span>
                    <input
                      type="text"
                      value={settings.auth.customerLoginPath ?? DEFAULT_PORTAL_PATHS.customerLoginPath}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          auth: {
                            ...settings.auth,
                            customerLoginPath: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''),
                          },
                        })
                      }
                      placeholder="account"
                      className="flex-1 px-2.5 py-2 text-xs font-mono-tabular bg-white focus:outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-[#6B5E52]">
                    Live URL:{' '}
                    <code className="font-mono-tabular text-[#7A241D]">
                      /{settings.auth.customerLoginPath || DEFAULT_PORTAL_PATHS.customerLoginPath}
                    </code>
                  </p>
                </div>
              </div>
            </div>

            {/* Section 1: SSO Provider Controls & Callbacks */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2.5 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#9A6F26]" />
                  <span>SSO Providers &amp; Authenticator Policy</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {OAUTH_PROVIDER_META.map((prov) => {
                    const checked = settings.auth[prov.settingKey] !== false;
                    return (
                      <label
                        key={prov.id}
                        className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              auth: {...settings.auth, [prov.settingKey]: e.target.checked},
                            })
                          }
                          className="mt-0.5 accent-[#7A241D]"
                        />
                        <span>
                          <strong className="block text-[#1F1A16]">Enable {prov.label} SSO</strong>
                          <span className="text-[#6B5E52]">{prov.description}</span>
                        </span>
                      </label>
                    );
                  })}

                  <label className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.auth.allowAdminSso}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          auth: {...settings.auth, allowAdminSso: e.target.checked},
                        })
                      }
                      className="mt-0.5 accent-[#7A241D]"
                    />
                    <span>
                      <strong className="block text-[#1F1A16]">Allow SSO on Admin Panel</strong>
                      <span className="text-[#6B5E52]">
                        Uncheck to disable SSO buttons on the Admin login screen.
                      </span>
                    </span>
                  </label>

                  <label className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.auth.authenticatorAppEnabled}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          auth: {...settings.auth, authenticatorAppEnabled: e.target.checked},
                        })
                      }
                      className="mt-0.5 accent-[#7A241D]"
                    />
                    <span>
                      <strong className="block text-[#1F1A16]">Authenticator App (2FA)</strong>
                      <span className="text-[#6B5E52]">
                        Allow 6-digit TOTP codes &amp; lost-mobile Email OTP recovery.
                      </span>
                    </span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Authorized Admin SSO Email IDs (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={allowedAdminEmailsText}
                    onChange={(e) => setAllowedAdminEmailsText(e.target.value)}
                    placeholder="founder@advityasanatani.in, manager@advityasanatani.in"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                  <p className="text-[11px] text-[#6B5E52] mt-1">
                    Your claimed Admin Email ({securityInfo?.adminEmail || 'not claimed'}) and any
                    active Admin team members are authorized when Admin SSO is enabled.
                  </p>
                </div>

                {securityInfo && (
                  <div className="p-3.5 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-2 text-[11px]">
                    <p className="font-semibold text-[#1F1A16] mb-1">
                      OAuth Credentials &amp; Redirect Callback URIs:
                    </p>
                    {OAUTH_PROVIDER_META.map((prov) => {
                      const isConf = Boolean(securityInfo.oauthConfigured?.[prov.id]);
                      const cbUrl = securityInfo.callbacks?.[prov.id] || `/auth/${prov.id}/callback`;
                      return (
                        <div
                          key={prov.id}
                          className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#E4D9C8]/60 first:border-t-0 first:pt-0"
                        >
                          <span className="font-semibold text-[#1F1A16]">
                            {prov.label}:{' '}
                            <span className={isConf ? 'text-[#2E6F40]' : 'text-[#9A6F26]'}>
                              {isConf
                                ? 'Configured via Secrets'
                                : `Set ${prov.envIdKey} & ${prov.envSecretKey}`}
                            </span>
                          </span>
                          <code className="px-2 py-0.5 bg-white border border-[#E4D9C8] rounded font-mono-tabular break-all">
                            {cbUrl}
                          </code>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Section 2: Admin Authenticator App Setup / Disable */}
              <div className="lg:col-span-5 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2.5">
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#9A6F26]" />
                    <span>Admin Authenticator (2FA)</span>
                  </h2>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                      securityInfo?.adminTotpEnabled
                        ? 'bg-[#2E6F40]/15 text-[#2E6F40]'
                        : 'bg-[#F3ECE1] text-[#6B5E52]'
                    }`}
                  >
                    {securityInfo?.adminTotpEnabled ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <p className="text-xs text-[#6B5E52] leading-relaxed">
                  Protect Merchant Admin logins (including SSO) with a 6-digit
                  Authenticator App code. If you lose your phone, Admin Email OTP recovery clears
                  and re-registers your authenticator.
                </p>

                {securityInfo?.adminTotpEnabled ? (
                  <button
                    type="button"
                    disabled={securityBusy}
                    onClick={handleDisableAdminTotp}
                    className="w-full py-2.5 text-xs font-semibold text-[#7A241D] border border-[#CDBEAA] hover:border-[#7A241D] rounded-md cursor-pointer"
                  >
                    Disable Admin Authenticator App
                  </button>
                ) : !adminTotpSetup ? (
                  <button
                    type="button"
                    disabled={securityBusy}
                    onClick={handleStartAdminTotpSetup}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded-md cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>{securityBusy ? 'Preparing QR...' : 'Link Admin Authenticator App'}</span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleConfirmAdminTotpSetup}
                    className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg space-y-3"
                  >
                    <div className="flex flex-col items-center text-center gap-2">
                      <img
                        src={adminTotpSetup.qrDataUrl}
                        alt="Admin Authenticator QR"
                        className="w-36 h-36 rounded border border-[#E4D9C8] bg-white p-1.5"
                      />
                      <code className="text-[11px] font-mono-tabular px-2 py-0.5 bg-white border border-[#E4D9C8] rounded">
                        {adminTotpSetup.secret}
                      </code>
                    </div>
                    <div className="flex gap-2">
                      <input
                        required
                        type="text"
                        maxLength={6}
                        value={adminTotpConfirmCode}
                        onChange={(e) => setAdminTotpConfirmCode(e.target.value)}
                        placeholder="6-digit code"
                        className="flex-1 px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                      />
                      <button
                        type="submit"
                        disabled={securityBusy}
                        className="px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] rounded cursor-pointer"
                      >
                        Activate
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Section 2B: Multi-Role Admin Users & Backend Roles */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2.5">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#9A6F26]" />
                    <span>Multi-Role Admin Team &amp; Portal Security</span>
                  </h2>
                  <p className="text-xs text-[#6B5E52]">
                    Create additional Admins, Catalog Managers, Order Fulfillment staff, or Support agents and toggle them Active/Disabled.
                  </p>
                </div>
                <span className="text-xs font-mono-tabular px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#E4D9C8]">
                  Current Role: <strong>{adminRole.replace('_', ' ')}</strong>
                </span>
              </div>

              {adminRole === 'super_admin' ? (
                <form
                  onSubmit={handleCreateAdminUser}
                  className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs"
                >
                  <div className="md:col-span-3">
                    <label className="block font-semibold mb-1">Team Member Name *</label>
                    <input
                      required
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      placeholder="e.g. Priya Verma"
                      className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block font-semibold mb-1">Admin Login Email *</label>
                    <input
                      required
                      type="email"
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="catalog@advityasanatani.in"
                      className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-semibold mb-1">Password *</label>
                    <input
                      required
                      type="password"
                      minLength={6}
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      placeholder="Min 6 chars"
                      className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-semibold mb-1">Role</label>
                    <select
                      value={newAdminRole}
                      onChange={(e) => setNewAdminRole(e.target.value as AdminRole)}
                      className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white"
                    >
                      <option value="super_admin">Super Admin</option>
                      <option value="catalog_manager">Catalog Manager</option>
                      <option value="order_fulfillment">Order Fulfillment</option>
                      <option value="support">Support</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      disabled={creatingAdmin}
                      className="w-full py-2 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
                    >
                      {creatingAdmin ? 'Adding...' : '+ Add Admin User'}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-xs text-[#9A6F26] bg-[#9A6F26]/10 px-3 py-2 rounded">
                  Only Super Admins can add or modify backend Admin team accounts.
                </p>
              )}

              {adminTeam.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E4D9C8] text-[#6B5E52]">
                        <th className="py-2 pr-4 font-semibold">Team Member</th>
                        <th className="py-2 pr-4 font-semibold">Role</th>
                        <th className="py-2 pr-4 font-semibold">Status</th>
                        <th className="py-2 text-right font-semibold">Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3ECE1]">
                      {adminTeam.map((member) => (
                        <tr key={member.id}>
                          <td className="py-2.5 pr-4">
                            <p className="font-semibold text-[#1F1A16]">{member.name}</p>
                            <p className="text-[#6B5E52]">{member.email}</p>
                          </td>
                          <td className="py-2.5 pr-4">
                            <select
                              disabled={adminRole !== 'super_admin'}
                              value={member.role}
                              onChange={(e) =>
                                void handleUpdateAdminTeam(member.id, {
                                  role: e.target.value as AdminRole,
                                })
                              }
                              className="px-2 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2] capitalize"
                            >
                              <option value="super_admin">Super Admin</option>
                              <option value="catalog_manager">Catalog Manager</option>
                              <option value="order_fulfillment">Order Fulfillment</option>
                              <option value="support">Support</option>
                            </select>
                          </td>
                          <td className="py-2.5 pr-4">
                            <span
                              className={`font-semibold ${
                                member.active ? 'text-[#2E6F40]' : 'text-[#7A241D]'
                              }`}
                            >
                              {member.active ? 'Active' : 'Disabled'}
                            </span>
                          </td>
                          <td className="py-2.5 text-right space-x-2">
                            {adminRole === 'super_admin' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleUpdateAdminTeam(member.id, {
                                      active: !member.active,
                                    })
                                  }
                                  className="px-2.5 py-1 border border-[#CDBEAA] rounded font-semibold cursor-pointer"
                                >
                                  {member.active ? 'Disable' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteAdminTeam(member.id)}
                                  className="px-2.5 py-1 text-[#7A241D] border border-[#7A241D]/30 rounded font-semibold cursor-pointer"
                                >
                                  Remove
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Section 3: Registered Users Access Control (Disable / Enable & Reset 2FA) */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2.5">
                <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#9A6F26]" />
                  <span>
                    User Accounts &amp; Access Controls ({securityInfo?.users.length || 0})
                  </span>
                </h2>
              </div>

              {!securityInfo || securityInfo.users.length === 0 ? (
                <p className="text-xs text-[#6B5E52]">
                  No registered customer users yet. Accounts created via Email, Google, Microsoft, or Guest Auto-Account
                  will appear here so you can enable, disable, or reset Authenticator 2FA.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E4D9C8] text-[#6B5E52]">
                        <th className="py-2 pr-4 font-semibold">User</th>
                        <th className="py-2 pr-4 font-semibold">Login Method</th>
                        <th className="py-2 pr-4 font-semibold">Authenticator 2FA</th>
                        <th className="py-2 pr-4 font-semibold">Access Status</th>
                        <th className="py-2 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3ECE1]">
                      {securityInfo.users.map((usr) => (
                        <tr key={usr.id}>
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-[#1F1A16]">{usr.name}</p>
                            <p className="text-[#6B5E52]">{usr.email}</p>
                          </td>
                          <td className="py-3 pr-4 capitalize text-[#4A3F35]">
                            {formatAuthProviderLabel(usr.authProvider || 'email')}
                          </td>
                          <td className="py-3 pr-4">
                            {usr.totpEnabled ? (
                              <span className="font-semibold text-[#2E6F40]">Active</span>
                            ) : (
                              <span className="text-[#6B5E52]">Not Linked</span>
                            )}
                          </td>
                          <td className="py-3 pr-4">
                            {usr.disabled ? (
                              <span className="font-semibold text-[#7A241D]">Disabled</span>
                            ) : (
                              <span className="font-semibold text-[#2E6F40]">Active</span>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={securityBusy}
                                onClick={() =>
                                  handleUpdateUserAccess(usr.id, {disabled: !usr.disabled})
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-[11px] font-semibold cursor-pointer ${
                                  usr.disabled
                                    ? 'border-[#2E6F40]/40 text-[#2E6F40] bg-[#2E6F40]/5'
                                    : 'border-[#7A241D]/30 text-[#7A241D] bg-[#7A241D]/5'
                                }`}
                              >
                                {usr.disabled ? (
                                  <>
                                    <UserCheck className="w-3.5 h-3.5" />
                                    <span>Enable User</span>
                                  </>
                                ) : (
                                  <>
                                    <UserX className="w-3.5 h-3.5" />
                                    <span>Disable User</span>
                                  </>
                                )}
                              </button>
                              {usr.totpEnabled && (
                                <button
                                  type="button"
                                  disabled={securityBusy}
                                  onClick={() => handleUpdateUserAccess(usr.id, {resetTotp: true})}
                                  className="px-2.5 py-1.5 rounded border border-[#E4D9C8] bg-[#FAF7F2] text-[#1F1A16] text-[11px] font-semibold cursor-pointer"
                                >
                                  Disable 2FA
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Section 4: Online Email OTP Template Builder & Live Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2.5">
                  Online Email OTP Template (Lost-Mobile Recovery &amp; Reset)
                </h2>
                <p className="text-xs text-[#6B5E52]">
                  Available variables:{' '}
                  <code className="font-mono-tabular bg-[#FAF7F2] px-1 rounded">{'{{name}}'}</code>{' '}
                  <code className="font-mono-tabular bg-[#FAF7F2] px-1 rounded">{'{{otp}}'}</code>{' '}
                  <code className="font-mono-tabular bg-[#FAF7F2] px-1 rounded">
                    {'{{purpose}}'}
                  </code>{' '}
                  <code className="font-mono-tabular bg-[#FAF7F2] px-1 rounded">
                    {'{{expiryMinutes}}'}
                  </code>{' '}
                  <code className="font-mono-tabular bg-[#FAF7F2] px-1 rounded">
                    {'{{storeName}}'}
                  </code>
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Email Subject Line
                  </label>
                  <input
                    type="text"
                    value={settings.auth.otpTemplate.subject}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        auth: {
                          ...settings.auth,
                          otpTemplate: {...settings.auth.otpTemplate, subject: e.target.value},
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Email Banner Heading
                  </label>
                  <input
                    type="text"
                    value={settings.auth.otpTemplate.heading}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        auth: {
                          ...settings.auth,
                          otpTemplate: {...settings.auth.otpTemplate, heading: e.target.value},
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Greeting &amp; Verification Message
                  </label>
                  <textarea
                    rows={3}
                    value={settings.auth.otpTemplate.introText}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        auth: {
                          ...settings.auth,
                          otpTemplate: {...settings.auth.otpTemplate, introText: e.target.value},
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Security Footer Note
                  </label>
                  <textarea
                    rows={2}
                    value={settings.auth.otpTemplate.footerText}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        auth: {
                          ...settings.auth,
                          otpTemplate: {...settings.auth.otpTemplate, footerText: e.target.value},
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Accent Color
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={settings.auth.otpTemplate.accentColor}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            auth: {
                              ...settings.auth,
                              otpTemplate: {
                                ...settings.auth.otpTemplate,
                                accentColor: e.target.value,
                              },
                            },
                          })
                        }
                        className="w-10 h-9 border border-[#E4D9C8] rounded bg-white p-0.5 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={settings.auth.otpTemplate.accentColor}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            auth: {
                              ...settings.auth,
                              otpTemplate: {
                                ...settings.auth.otpTemplate,
                                accentColor: e.target.value,
                              },
                            },
                          })
                        }
                        className="flex-1 px-2.5 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      OTP Validity (Minutes)
                    </label>
                    <input
                      type="number"
                      min={3}
                      max={30}
                      value={settings.auth.otpTemplate.expiryMinutes}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          auth: {
                            ...settings.auth,
                            otpTemplate: {
                              ...settings.auth.otpTemplate,
                              expiryMinutes: Math.max(3, Math.min(30, Number(e.target.value || 10))),
                            },
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>
                </div>

                <form
                  onSubmit={handleSendOtpTemplateTest}
                  className="pt-3 border-t border-[#F3ECE1] flex gap-2"
                >
                  <input
                    required
                    type="email"
                    value={otpTestEmail}
                    onChange={(e) => setOtpTestEmail(e.target.value)}
                    placeholder="Send test OTP email to..."
                    className="flex-1 px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                  <button
                    type="submit"
                    disabled={securityBusy}
                    className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] rounded cursor-pointer whitespace-nowrap"
                  >
                    Save &amp; Send Test OTP
                  </button>
                </form>
              </div>

              {/* Live OTP Email Visual Preview */}
              <div className="lg:col-span-6 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                  Live Email OTP Preview
                </h2>
                <p className="text-xs text-[#6B5E52]">
                  Subject:{' '}
                  <strong className="text-[#1F1A16]">
                    {settings.auth.otpTemplate.subject
                      .replace(/\{\{otp\}\}/g, '482915')
                      .replace(/\{\{purpose\}\}/g, 'Authenticator Recovery')
                      .replace(/\{\{storeName\}\}/g, settings.email.fromName || 'Advitya Store')}
                  </strong>
                </p>

                <div className="border border-[#E4D9C8] rounded-lg overflow-hidden bg-[#FAF7F2]">
                  <div
                    className="px-6 py-4 text-white"
                    style={{backgroundColor: settings.auth.otpTemplate.accentColor || '#7A241D'}}
                  >
                    <p className="text-[11px] uppercase tracking-[0.14em] opacity-85">
                      {settings.email.fromName || 'Advitya Sanatani Store'}
                    </p>
                    <h3 className="font-display text-2xl font-semibold mt-0.5">
                      {settings.auth.otpTemplate.heading}
                    </h3>
                  </div>
                  <div className="p-6 bg-white space-y-4 text-xs text-[#3A3027] leading-relaxed">
                    <p>
                      {settings.auth.otpTemplate.introText
                        .replace(/\{\{name\}\}/g, 'Aarav Sharma')
                        .replace(/\{\{purpose\}\}/g, 'Authenticator App Recovery (Mobile Lost)')
                        .replace(
                          /\{\{expiryMinutes\}\}/g,
                          String(settings.auth.otpTemplate.expiryMinutes),
                        )
                        .replace(/\{\{storeName\}\}/g, settings.email.fromName || 'Advitya Store')
                        .replace(/\{\{otp\}\}/g, '482915')}
                    </p>
                    <div
                      className="p-4 rounded-lg bg-[#FAF7F2] border text-center"
                      style={{borderColor: settings.auth.otpTemplate.accentColor || '#7A241D'}}
                    >
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#6B5E52] mb-1">
                        One-Time Verification Code
                      </p>
                      <p
                        className="font-mono-tabular text-2xl font-bold tracking-[0.28em]"
                        style={{color: settings.auth.otpTemplate.accentColor || '#7A241D'}}
                      >
                        482915
                      </p>
                    </div>
                    <p className="text-[11px] text-[#6B5E52] border-t border-[#F3ECE1] pt-3">
                      {settings.auth.otpTemplate.footerText
                        .replace(
                          /\{\{expiryMinutes\}\}/g,
                          String(settings.auth.otpTemplate.expiryMinutes),
                        )
                        .replace(/\{\{storeName\}\}/g, settings.email.fromName || 'Advitya Store')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6C: Product Ratings, Verified Reviews & Ask a Question Q&A */}
        {activeTab === 'reviews' && settings && (
          <ReviewsManagerTab
            token={token}
            reviews={reviews}
            questions={questions}
            products={products}
            settings={settings}
            onSaveSettings={handleSaveSettings}
            onRefreshReviews={() => fetchAdminData(token)}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {/* TAB 6D: Coupons & Eligibility Rules */}
        {activeTab === 'coupons' && (
          <CouponsManagerTab
            token={token}
            coupons={coupons}
            products={products}
            onRefreshCoupons={() => fetchAdminData(token)}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {/* TAB 6E: Shipping Zones, Classes & Tax Automation */}
        {activeTab === 'shipping_tax' && settings && (
          <ShippingAndTaxTab
            token={token}
            settings={settings}
            setSettings={setSettings}
            savingSettings={savingSettings}
            onSaveSettings={handleSaveSettings}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {/* TAB 6F: Customizable Order Tax Invoice PDF */}
        {activeTab === 'invoice' && settings && (
          <InvoiceSetupTab
            token={token}
            settings={settings}
            setSettings={setSettings}
            latestOrder={orders[0]}
            savingSettings={savingSettings}
            uploadImage={uploadServerImage}
            onSaveSettings={handleSaveSettings}
            onError={setErrorMsg}
          />
        )}

        {/* TAB 6G: CMS Pages, Blog Posts, Contact 100 Styles & Mobile App Sync */}
        {activeTab === 'cms' && (
          <CmsPagesAndPostsTab
            token={token}
            pages={cmsPages}
            categories={settings?.homepage.categories || []}
            settings={settings}
            setSettings={setSettings}
            savingSettings={savingSettings}
            onSaveSettings={handleSaveSettings}
            uploadImage={uploadServerImage}
            onRefreshPages={() => fetchAdminData(token)}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {activeTab === 'seo' && (
          <SeoSearchConsoleTab
            token={token}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {activeTab === 'login_studio' && settings && (
          <LoginPanelStudioTab
            token={token}
            settings={settings}
            mediaItems={settings.mediaLibrary || []}
            onMediaUpdated={handleMediaLibraryUpdated}
            saving={savingSettings}
            onSaveSettings={handleSaveSettings}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {activeTab === 'cart_studio' && settings && (
          <CartStudioTab
            settings={settings}
            setSettings={setSettings}
            saving={savingSettings}
            onSaveSettings={handleSaveSettings}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {activeTab === 'checkout_studio' && settings && (
          <CheckoutStudioTab
            settings={settings}
            setSettings={setSettings}
            saving={savingSettings}
            onSaveSettings={handleSaveSettings}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {/* TAB 6H: Analytics & Marketing Feeds */}
        {activeTab === 'analytics' && settings && (
          <AnalyticsAndFeedsTab
            token={token}
            analytics={analytics}
            settings={settings}
            setSettings={setSettings}
            onSaveSettings={handleSaveSettings}
            onRefreshAnalytics={() => fetchAdminData(token)}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {/* TAB 3D: Dedicated Color & Size Studio (Isolated Protected Colors + Cart + Logo + Sizes) */}
        {activeTab === 'colors' && settings && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                  Color &amp; Size Studio
                </h1>
                <p className="text-sm text-[#6B5E52]">
                  Manage every color token independently (Header, Hyperlinks, Cart Drawer, Image Logo Only frame, Home Page, Category Page, Product Descriptions, Testimonials &amp; Font Pixel Sizes). Saved securely in database.
                </p>
              </div>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => void handleSaveSettings(settings)}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
              >
                {savingSettings ? 'Saving...' : 'Save Color & Size Studio'}
              </button>
            </div>
            <ThemeColorsAdminEditor
              activeTheme={{
                ...DEFAULT_THEME_CONFIG,
                ...(settings.theme || {}),
              }}
              saving={savingSettings}
              onUpdateTheme={(nextTheme) => setSettings({...settings, theme: nextTheme})}
              onSaveNow={() => void handleSaveSettings(settings)}
              settings={settings}
              setSettings={setSettings}
              focusSectionId={focusColorSectionId}
              onJumpHandled={() => setFocusColorSectionId(null)}
            />
          </div>
        )}

        {/* TAB 3E: Media Library */}
        {activeTab === 'media' && settings && (
          <MediaLibraryTab
            token={token}
            initialItems={settings.mediaLibrary}
            onMediaUpdated={handleMediaLibraryUpdated}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {/* TAB 3F: Saved Size Charts Library */}
        {activeTab === 'size_charts' && settings && (
          <SizeChartsLibraryTab
            settings={settings}
            saving={savingSettings}
            onSaveSettings={handleSaveSettings}
            onFeedback={setFeedbackMsg}
          />
        )}

        {/* TAB 3G: Reusable Product Spec & Custom Tab Templates */}
        {activeTab === 'spec_templates' && settings && (
          <SpecTemplatesLibraryTab
            settings={settings}
            saving={savingSettings}
            onSaveSettings={handleSaveSettings}
            onFeedback={setFeedbackMsg}
          />
        )}

        {/* TAB 3H: All Shortcodes & Custom Shortcode Builder */}
        {activeTab === 'shortcodes' && settings && (
          <ShortcodesManagerTab
            settings={settings}
            saving={savingSettings}
            onSaveSettings={handleSaveSettings}
            onFeedback={setFeedbackMsg}
          />
        )}

        {/* TAB 6B2: Footer Studio (100 Styles & Multi-Row Column Builder) */}
        {activeTab === 'footer_studio' && settings && (
          <FooterStudioAndBuilderTab
            settings={settings}
            setSettings={setSettings}
            onSaveSettings={handleSaveSettings}
            savingSettings={savingSettings}
            onUploadImage={handleCmsImageUpload}
            uploadingTarget={uploadingTarget}
            onJumpToColorSection={jumpToColorSection}
          />
        )}

        {/* TAB 6J: Multi-Seller Marketplace & Commission Ledger */}
        {activeTab === 'multi_seller' && settings && (
          <MultiSellerAdminTab
            token={token}
            settings={settings}
            setSettings={setSettings}
            onSaveSettings={handleSaveSettings}
            savingSettings={savingSettings}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
            onCatalogUpdated={onCatalogUpdated}
          />
        )}

        {/* TAB 6I: HPOS SQLite, Webhooks, CLI & REST API */}
        {activeTab === 'webhooks_cli' && (
          <WebhooksAndCliTab
            token={token}
            webhooks={webhooks}
            webhookLogs={webhookLogs}
            hposStats={hposStats}
            onRefreshWebhooks={() => fetchAdminData(token)}
            onFeedback={setFeedbackMsg}
            onError={setErrorMsg}
          />
        )}

        {/* TAB 7: PHP Website + Database Download & Deployment Guide */}
        {activeTab === 'php' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
                  Download PHP Website + MySQL Database
                </h1>
                <p className="text-sm text-[#6B5E52]">
                  Download the full PHP + MySQL bundle (shipping methods, India &amp; Global courier
                  APIs, Shiprocket sync, invoice prefix/suffix, illustrated HTML &amp; PDF manuals).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    void downloadAuthenticatedBlob(
                      '/api/admin/config-manual.pdf',
                      token,
                      'Configuration-Manual.pdf',
                      setErrorMsg,
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold text-[#1F1A16] bg-white border border-[#CDBEAA] hover:bg-[#FAF7F2] rounded-md cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#7A241D]" />
                  <span>Download Illustrated Manual PDF</span>
                </button>
                <button
                  type="button"
                  disabled={downloadingZip}
                  onClick={handleDownloadZipBundle}
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {downloadingZip
                      ? 'Generating ZIP...'
                      : 'Download Complete ZIP (PHP + SQL + Images)'}
                  </span>
                </button>
              </div>
            </div>

            <DatabaseSyncAndBackupPanel
              token={token}
              onFeedback={setFeedbackMsg}
              onError={setErrorMsg}
              onDataRestored={() => {
                void fetchAdminData(token);
                onCatalogUpdated();
              }}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border border-[#E4D9C8] rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#7A241D]">
                  1. Product Creation &amp; Swatches
                </p>
                <svg viewBox="0 0 280 96" className="w-full h-24 rounded border border-[#EFE6D8] bg-[#FAF7F2]">
                  <rect x="10" y="12" width="120" height="72" rx="6" fill="#FFFFFF" stroke="#D5C6B2" />
                  <text x="18" y="28" fontSize="9" fontWeight="bold" fill="#1F1A16">Attributes</text>
                  <rect x="18" y="34" width="32" height="14" rx="3" fill="#F3ECE1" />
                  <text x="23" y="44" fontSize="8" fill="#4A3F35">Small</text>
                  <rect x="54" y="34" width="34" height="14" rx="3" fill="#7A241D" />
                  <text x="58" y="44" fontSize="8" fill="#FFFFFF">Medium</text>
                  <circle cx="24" cy="64" r="7" fill="#B91C1C" stroke="#1F1A16" strokeWidth="1.5" />
                  <circle cx="44" cy="64" r="7" fill="#1D4ED8" />
                  <circle cx="64" cy="64" r="7" fill="#EAB308" />
                  <path d="M135 48 L155 48" stroke="#7A241D" strokeWidth="2" markerEnd="url(#arr)" />
                  <rect x="158" y="12" width="112" height="72" rx="6" fill="#FFFFFF" stroke="#D5C6B2" />
                  <text x="166" y="28" fontSize="9" fontWeight="bold" fill="#1F1A16">Gallery Swap</text>
                  <rect x="166" y="35" width="96" height="40" rx="4" fill="#F8F2E6" stroke="#D5C6B2" />
                  <text x="174" y="59" fontSize="8" fill="#7A241D">Color Image Auto-Swap</text>
                </svg>
                <p className="text-[11px] text-[#6B5E52]">
                  Create Size/Color option groups, attach hex swatches or gallery photos, and set HSN + L×W×H cm.
                </p>
              </div>

              <div className="bg-white border border-[#E4D9C8] rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#7A241D]">
                  2. Shiprocket &amp; Global APIs
                </p>
                <svg viewBox="0 0 280 96" className="w-full h-24 rounded border border-[#EFE6D8] bg-[#FAF7F2]">
                  <rect x="10" y="14" width="76" height="68" rx="6" fill="#FFFFFF" stroke="#D5C6B2" />
                  <text x="18" y="32" fontSize="8.5" fontWeight="bold" fill="#1F1A16">Admin Catalog</text>
                  <text x="18" y="46" fontSize="7.5" fill="#6B5E52">SKU + HSN</text>
                  <text x="18" y="58" fontSize="7.5" fill="#6B5E52">Ship Method ₹</text>
                  <path d="M90 48 L112 48" stroke="#2E6F40" strokeWidth="2" />
                  <rect x="114" y="14" width="74" height="68" rx="6" fill="#EDF7F0" stroke="#A7D7B5" />
                  <text x="122" y="34" fontSize="8.5" fontWeight="bold" fill="#2E6F40">Shiprocket</text>
                  <text x="122" y="48" fontSize="7.5" fill="#1F1A16">Auto SKU Push</text>
                  <text x="122" y="60" fontSize="7.5" fill="#1F1A16">Live PIN Rates</text>
                  <path d="M192 48 L210 48" stroke="#7A241D" strokeWidth="2" />
                  <rect x="212" y="14" width="58" height="68" rx="6" fill="#FFFFFF" stroke="#D5C6B2" />
                  <text x="219" y="34" fontSize="8" fontWeight="bold" fill="#1F1A16">15 Couriers</text>
                  <text x="219" y="48" fontSize="7" fill="#6B5E52">Delhivery</text>
                  <text x="219" y="59" fontSize="7" fill="#6B5E52">DHL/FedEx</text>
                  <text x="219" y="70" fontSize="7" fill="#6B5E52">Local Pickup</text>
                </svg>
                <p className="text-[11px] text-[#6B5E52]">
                  Store API secrets in server <code>.env</code>, enable India/Global partners, and show exact shipping prices at checkout.
                </p>
              </div>

              <div className="bg-white border border-[#E4D9C8] rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#7A241D]">
                  3. Last-Moment Swap &amp; Invoice
                </p>
                <svg viewBox="0 0 280 96" className="w-full h-24 rounded border border-[#EFE6D8] bg-[#FAF7F2]">
                  <rect x="10" y="14" width="122" height="68" rx="6" fill="#FFFFFF" stroke="#D5C6B2" />
                  <text x="18" y="30" fontSize="8.5" fontWeight="bold" fill="#1F1A16">Manual Order ID</text>
                  <rect x="18" y="36" width="106" height="16" rx="3" fill="#FAF7F2" stroke="#D5C6B2" />
                  <text x="22" y="47" fontSize="7.5" fill="#7A241D">ORD-2026-0091</text>
                  <text x="18" y="68" fontSize="7.5" fill="#2E6F40">Swap Courier Anytime</text>
                  <rect x="142" y="14" width="128" height="68" rx="6" fill="#FFFFFF" stroke="#D5C6B2" />
                  <text x="150" y="30" fontSize="8.5" fontWeight="bold" fill="#1F1A16">Invoice Prefix/Suffix</text>
                  <rect x="150" y="38" width="112" height="22" rx="3" fill="#F8F2E6" stroke="#D5C6B2" />
                  <text x="155" y="52" fontSize="8" fontWeight="bold" fill="#1F1A16">ADV-2026-0091-GST</text>
                </svg>
                <p className="text-[11px] text-[#6B5E52]">
                  Edit Manual Order IDs, swap Shiprocket/courier partners before pickup, and format PDFs with custom prefix/suffix.
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3 text-sm text-[#4A3F35]">
              <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                How to Deploy PHP Website on cPanel / DirectAdmin / CWP7 / aaPanel / Docker / XAMPP
              </h2>
              <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
                <li>
                  Click <strong>Download Complete ZIP</strong> above to save{' '}
                  <code className="font-mono-tabular">advitya-sanatani-php-website-with-db.zip</code>{' '}
                  (includes <code className="font-mono-tabular">CONFIGURATION_GUIDE.html</code>,{' '}
                  <code className="font-mono-tabular">backups/latest_settings_backup.json</code> &amp;{' '}
                  <code className="font-mono-tabular">.csv</code>, and{' '}
                  <code className="font-mono-tabular">Configuration-Manual.pdf</code>).
                </li>
                <li>
                  In cPanel, DirectAdmin, CWP7, aaPanel, or phpMyAdmin/Adminer, create a database (e.g.{' '}
                  <code className="font-mono-tabular">advitya_sanatani</code>), and import{' '}
                  <code className="font-mono-tabular">database-dump.sql</code> (includes schema +
                  <code className="font-mono-tabular">shipping_methods</code>, courier flags, invoice prefix/suffix, products, and orders).
                </li>
                <li>
                  Extract the ZIP contents into <code className="font-mono-tabular">public_html/</code>{' '}
                  (or <code className="font-mono-tabular">/www/wwwroot/</code> in aaPanel or{' '}
                  <code className="font-mono-tabular">htdocs/</code> in XAMPP), copy{' '}
                  <code className="font-mono-tabular">.env.example</code> to{' '}
                  <code className="font-mono-tabular">.env</code>, and configure MySQL/PostgreSQL, courier API keys, payment gateways, and SMTP/REST email secrets server-side.
                </li>
                <li>
                  Visit <code className="font-mono-tabular">index.php</code> for the store,{' '}
                  <code className="font-mono-tabular">admin.php</code> for Product/Shipping/Courier/Order
                  management, and <code className="font-mono-tabular">CONFIGURATION_GUIDE.html</code> for visual walkthroughs.
                </li>
              </ol>
            </div>

            {phpFiles.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-4 bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
                  <div className="px-4 py-3 bg-[#FAF7F2] border-b border-[#E4D9C8] text-xs font-semibold text-[#6B5E52]">
                    Included Files ({phpFiles.length})
                  </div>
                  <div className="divide-y divide-[#F3ECE1]">
                    {phpFiles.map((file) => (
                      <button
                        key={file.filename}
                        type="button"
                        onClick={() => setSelectedPhpFile(file.filename)}
                        className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                          activePhpDoc?.filename === file.filename
                            ? 'bg-[#F8F2E6] text-[#7A241D]'
                            : 'hover:bg-[#FAF7F2] text-[#1F1A16]'
                        }`}
                      >
                        <p className="font-mono-tabular text-xs font-semibold">{file.filename}</p>
                        <p className="text-[11px] text-[#6B5E52] mt-0.5 line-clamp-1">
                          {file.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {activePhpDoc && (
                  <div className="lg:col-span-8 bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
                    <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-[#E4D9C8] flex items-center justify-between gap-4">
                      <div>
                        <p className="font-mono-tabular text-sm font-semibold text-[#1F1A16]">
                          {activePhpDoc.filename}
                        </p>
                        <p className="text-xs text-[#6B5E52]">{activePhpDoc.description}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => copyFileContent(activePhpDoc.filename, activePhpDoc.content)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#CDBEAA] rounded bg-white hover:bg-[#F3ECE1] cursor-pointer"
                        >
                          {copiedFile === activePhpDoc.filename ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#2E6F40]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadFile(activePhpDoc.filename, activePhpDoc.content)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download File</span>
                        </button>
                      </div>
                    </div>
                    <pre className="p-5 text-xs font-mono-tabular bg-[#1F1A16] text-[#F3ECE1] overflow-x-auto max-h-[540px] leading-relaxed">
                      <code>{activePhpDoc.content}</code>
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <MediaPickerModal
        isOpen={Boolean(mediaPickerState)}
        token={token}
        mediaFilter={mediaPickerState?.filter || 'all'}
        initialItems={settings?.mediaLibrary}
        onSelect={(item) => {
          const bannerMediaType: BannerMediaType = item.mediaType === 'video' ? 'video' : 'image';
          mediaPickerState?.onSelect(item.url, bannerMediaType);
          setMediaPickerState(null);
        }}
        onClose={() => setMediaPickerState(null)}
      />

      <ImageLightboxModal
        open={lightboxState.open}
        images={lightboxState.images}
        initialIndex={lightboxState.initialIndex}
        title={lightboxState.title}
        onClose={() => setLightboxState((prev) => ({...prev, open: false}))}
      />
    </div>
  );
}
