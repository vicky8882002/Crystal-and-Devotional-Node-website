import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Coins,
  Download,
  ExternalLink,
  HelpCircle,
  LogOut,
  MessageSquare,
  Package,
  Palette,
  Plus,
  Printer,
  ShieldCheck,
  Store,
  Tag,
  Trash2,
  Truck,
  UploadCloud,
  Wallet,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useState, type ChangeEvent, type FormEvent} from 'react';
import {
  formatCurrency,
  type Coupon,
  type CurrencyCode,
  type MarketplaceDispute,
  type MultiSellerConfig,
  type OAuthProviderId,
  type OrderLineItem,
  type OrderStatus,
  type OrderVendorSplit,
  type PayoutGatewayMethod,
  type Product,
  type ProductQuestion,
  type VendorInquiryMessage,
  type VendorPayoutRecord,
  type VendorProfile,
  type VendorWithdrawalRequest,
} from '../lib/storeTypes.ts';
import {OAUTH_PROVIDER_META} from '../lib/oauthMeta.ts';
import {ResilientImage} from './ResilientImage.tsx';
import {PortalModal} from './PortalModal.tsx';
import {SsoButtonsGrid} from './SsoButtonsGrid.tsx';
import {LoginPanelThemedShell} from './LoginPanelThemedShell.tsx';
import {
  DEFAULT_LOGIN_PANELS_CONFIG,
  type LoginPanelPortalConfig,
} from '../lib/loginPanelDesigns.ts';

interface SellerPortalPanelProps {
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  categories: string[];
  onVisitStorefront?: (slug: string) => void;
  vendorLoginTheme?: LoginPanelPortalConfig;
  websiteName?: string;
}

interface VendorOrderSplitRow extends OrderVendorSplit {
  orderNumber: string;
  customerName?: string;
  shippingCity?: string;
  shippingState?: string;
  shippingPinCode?: string;
  shippingAddress?: string;
  paymentMethod?: string;
  status: OrderStatus;
  createdAt: string;
  items?: OrderLineItem[];
}

interface MasterCatalogEntry {
  id: string;
  name: string;
  category: string;
  salePrice: number;
}

interface VendorBalances {
  netLifetime: number;
  heldBalanceInr: number;
  availableBalanceInr: number;
  pendingWithdrawalInr: number;
}

type SellerTabKey =
  | 'overview'
  | 'products'
  | 'orders'
  | 'withdrawals'
  | 'shipping'
  | 'branding'
  | 'coupons'
  | 'support';

export function SellerPortalPanel({
  currency,
  rates,
  categories,
  onVisitStorefront,
  vendorLoginTheme,
  websiteName,
}: SellerPortalPanelProps) {
  const [vendorToken, setVendorToken] = useState('');
  const [vendor, setVendor] = useState<VendorProfile | null>(null);
  const [multiConfig, setMultiConfig] = useState<MultiSellerConfig | null>(null);
  const [balances, setBalances] = useState<VendorBalances>({
    netLifetime: 0,
    heldBalanceInr: 0,
    availableBalanceInr: 0,
    pendingWithdrawalInr: 0,
  });
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [masterCatalog, setMasterCatalog] = useState<MasterCatalogEntry[]>([]);
  const [orderSplits, setOrderSplits] = useState<VendorOrderSplitRow[]>([]);
  const [payouts, setPayouts] = useState<VendorPayoutRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<VendorWithdrawalRequest[]>([]);
  const [myCoupons, setMyCoupons] = useState<Coupon[]>([]);
  const [myQuestions, setMyQuestions] = useState<ProductQuestion[]>([]);
  const [myInquiries, setMyInquiries] = useState<VendorInquiryMessage[]>([]);
  const [myDisputes, setMyDisputes] = useState<MarketplaceDispute[]>([]);

  const [activeTab, setActiveTab] = useState<SellerTabKey>('overview');

  // Auth / Become-a-Seller State
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfscCode, setBankIfscCode] = useState('');
  const [payoutUpiOrBank, setPayoutUpiOrBank] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState('');
  const [ssoEnabledMap, setSsoEnabledMap] = useState<Partial<Record<OAuthProviderId, boolean>>>({});
  const [ssoBusy, setSsoBusy] = useState<OAuthProviderId | ''>('');

  // Product Form & Bulk CSV State
  const [prodName, setProdName] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodCategory, setProdCategory] = useState(categories[0] || 'Rudraksha');
  const [prodRegularPrice, setProdRegularPrice] = useState('1499');
  const [prodSalePrice, setProdSalePrice] = useState('1051');
  const [prodStock, setProdStock] = useState('15');
  const [prodImageUrl, setProdImageUrl] = useState(
    '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
  );
  const [prodShortDesc, setProdShortDesc] = useState('');
  const [prodSharedMasterId, setProdSharedMasterId] = useState('');
  const [submittingProd, setSubmittingProd] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [prodMsg, setProdMsg] = useState('');
  const [prodErr, setProdErr] = useState('');
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvBusy, setCsvBusy] = useState(false);

  // Fulfillment & Packing Slip Modal
  const [packingSlipOrder, setPackingSlipOrder] = useState<VendorOrderSplitRow | null>(null);
  const [fulfillDrafts, setFulfillDrafts] = useState<
    Record<string, {status: string; courier: string; tracking: string}>
  >({});
  const [orderMsg, setOrderMsg] = useState('');

  // Withdrawal Request State
  const [wdrAmount, setWdrAmount] = useState('500');
  const [wdrGateway, setWdrGateway] = useState<PayoutGatewayMethod>('bank_transfer');
  const [wdrAccount, setWdrAccount] = useState('');
  const [wdrBusy, setWdrBusy] = useState(false);
  const [wdrMsg, setWdrMsg] = useState('');
  const [wdrErr, setWdrErr] = useState('');

  // Shipping & Store Branding Draft State
  const [shipZones, setShipZones] = useState('All India & International Dispatch');
  const [shipFlatRate, setShipFlatRate] = useState('79');
  const [shipPerKgRate, setShipPerKgRate] = useState('40');
  const [shipFreeOver, setShipFreeOver] = useState('999');
  const [shipEstDays, setShipEstDays] = useState('3–5 business days');

  const [brandStoreName, setBrandStoreName] = useState('');
  const [brandDesc, setBrandDesc] = useState('');
  const [brandReturnPolicy, setBrandReturnPolicy] = useState('');
  const [brandResponseTime, setBrandResponseTime] = useState('Replies within 2–4 hrs');
  const [brandLogoUrl, setBrandLogoUrl] = useState('');
  const [brandBannerUrl, setBrandBannerUrl] = useState('');
  const [brandVacationMode, setBrandVacationMode] = useState(false);
  const [brandVacationMsg, setBrandVacationMsg] = useState('');
  const [brandIg, setBrandIg] = useState('');
  const [brandFb, setBrandFb] = useState('');
  const [brandYt, setBrandYt] = useState('');
  const [brandWeb, setBrandWeb] = useState('');
  const [brandGst, setBrandGst] = useState('');
  const [brandPan, setBrandPan] = useState('');
  const [brandBankAcc, setBrandBankAcc] = useState('');
  const [brandIfsc, setBrandIfsc] = useState('');
  const [brandKycDoc, setBrandKycDoc] = useState('');
  const [brandPayoutUpi, setBrandPayoutUpi] = useState('');
  const [settingsMsg, setSettingsMsg] = useState('');
  const [settingsErr, setSettingsErr] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Store Coupons State
  const [cpnCode, setCpnCode] = useState('');
  const [cpnType, setCpnType] = useState<'percentage' | 'fixed_cart'>('percentage');
  const [cpnAmount, setCpnAmount] = useState('10');
  const [cpnMinSpend, setCpnMinSpend] = useState('499');
  const [cpnFreeShip, setCpnFreeShip] = useState(false);
  const [cpnDesc, setCpnDesc] = useState('');
  const [cpnMsg, setCpnMsg] = useState('');
  const [cpnErr, setCpnErr] = useState('');

  // Support Replies State
  const [qnaReplyDrafts, setQnaReplyDrafts] = useState<Record<string, string>>({});
  const [inqReplyDrafts, setInqReplyDrafts] = useState<Record<string, string>>({});
  const [dspReplyDrafts, setDspReplyDrafts] = useState<Record<string, string>>({});
  const [supportMsg, setSupportMsg] = useState('');

  function authHeaders(includeJson = false): Record<string, string> {
    const h: Record<string, string> = {};
    if (includeJson) h['Content-Type'] = 'application/json';
    if (vendorToken && vendorToken !== 'cookie') {
      h.Authorization = `Bearer ${vendorToken}`;
    }
    return h;
  }

  const syncFormDraftsFromVendor = useCallback((v: VendorProfile) => {
    setShipZones(v.shippingSettings?.zonesLabel || 'All India & International Dispatch');
    setShipFlatRate(String(v.shippingSettings?.flatRateInr ?? 79));
    setShipPerKgRate(String(v.shippingSettings?.perKgRateInr ?? 40));
    setShipFreeOver(String(v.shippingSettings?.freeShippingThresholdInr ?? 999));
    setShipEstDays(v.shippingSettings?.estimatedDays || '3–5 business days');

    setBrandStoreName(v.storeName || '');
    setBrandDesc(v.description || '');
    setBrandReturnPolicy(v.returnPolicy || '');
    setBrandResponseTime(v.responseTimeLabel || 'Replies within 2–4 hrs');
    setBrandLogoUrl(v.logoUrl || '');
    setBrandBannerUrl(v.bannerUrl || '');
    setBrandVacationMode(Boolean(v.vacationMode));
    setBrandVacationMsg(v.vacationMessage || '');
    setBrandIg(v.socialLinks?.instagram || '');
    setBrandFb(v.socialLinks?.facebook || '');
    setBrandYt(v.socialLinks?.youtube || '');
    setBrandWeb(v.socialLinks?.website || '');
    setBrandGst(v.gstNumber || '');
    setBrandPan(v.panNumber || '');
    setBrandBankAcc(v.bankAccountNumber || '');
    setBrandIfsc(v.bankIfscCode || '');
    setBrandKycDoc(v.kycDocumentUrl || '');
    setBrandPayoutUpi(v.payoutUpiOrBank || '');
    setWdrAccount(v.payoutUpiOrBank || v.bankAccountNumber || '');
  }, []);

  const loadVendorDashboard = useCallback(
    async (tok: string) => {
      try {
        const res = await fetch('/api/vendors/me', {
          credentials: 'include',
          headers: tok && tok !== 'cookie' ? {Authorization: `Bearer ${tok}`} : undefined,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          vendor: VendorProfile;
          multiSellerConfig: MultiSellerConfig;
          balances?: VendorBalances;
          products: Product[];
          masterCatalog?: MasterCatalogEntry[];
          orderSplits: VendorOrderSplitRow[];
          payouts: VendorPayoutRecord[];
          withdrawals?: VendorWithdrawalRequest[];
          coupons?: Coupon[];
          questions?: ProductQuestion[];
          inquiries?: VendorInquiryMessage[];
          disputes?: MarketplaceDispute[];
        };
        setVendor(data.vendor);
        setMultiConfig(data.multiSellerConfig);
        if (data.balances) setBalances(data.balances);
        setMyProducts(data.products || []);
        setMasterCatalog(data.masterCatalog || []);
        setOrderSplits(data.orderSplits || []);
        setPayouts(data.payouts || []);
        setWithdrawals(data.withdrawals || []);
        setMyCoupons(data.coupons || []);
        setMyQuestions(data.questions || []);
        setMyInquiries(data.inquiries || []);
        setMyDisputes(data.disputes || []);
        syncFormDraftsFromVendor(data.vendor);
      } catch {
        // ignore transient error
      }
    },
    [syncFormDraftsFromVendor],
  );

  useEffect(() => {
    fetch('/api/vendors/session', {credentials: 'include'})
      .then((r) => (r.ok ? r.json() : null))
      .then((data: {authenticated?: boolean; token?: string; vendor?: VendorProfile} | null) => {
        if (data?.authenticated && data.vendor) {
          setVendorToken(data.token || 'cookie');
          setVendor(data.vendor);
          void loadVendorDashboard(data.token || '');
        }
      })
      .catch(() => {});

    fetch('/api/auth/oauth/providers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: {enabled?: Partial<Record<OAuthProviderId, boolean>>} | null) => {
        if (data?.enabled) {
          setSsoEnabledMap(data.enabled);
        }
      })
      .catch(() => {});
  }, [loadVendorDashboard]);

  useEffect(() => {
    function handleVendorOAuthMessage(event: MessageEvent) {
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
        vendor?: VendorProfile;
        error?: string;
      };
      if (data.type === 'OAUTH_AUTH_ERROR' && data.role === 'vendor') {
        setSsoBusy('');
        setAuthErr(data.error || 'Seller SSO sign-in failed.');
        return;
      }
      if (data.type === 'OAUTH_AUTH_SUCCESS' && data.role === 'vendor' && data.vendor) {
        setSsoBusy('');
        setAuthErr('');
        const tok = data.token || '';
        if (tok) {
          void fetch('/api/auth/oauth/sync-cookie', {
            method: 'POST',
            credentials: 'include',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({role: 'vendor', token: tok, rememberMe}),
          }).catch(() => {});
        }
        setVendorToken(tok);
        setVendor(data.vendor);
        void loadVendorDashboard(tok);
      }
    }
    window.addEventListener('message', handleVendorOAuthMessage);
    return () => window.removeEventListener('message', handleVendorOAuthMessage);
  }, [loadVendorDashboard, rememberMe]);

  async function startVendorOAuthPopup(provider: OAuthProviderId) {
    setAuthErr('');
    setSsoBusy(provider);
    const label = OAUTH_PROVIDER_META.find((m) => m.id === provider)?.label || provider;
    try {
      const res = await fetch(`/api/auth/oauth/url?provider=${provider}&role=vendor`);
      const data = (await res.json()) as {url?: string; error?: string};
      if (!res.ok || !data.url) {
        setSsoBusy('');
        setAuthErr(data.error || `${label} Seller SSO is currently unavailable.`);
        return;
      }
      const popup = window.open(
        data.url,
        `advitya_vendor_${provider}_oauth`,
        'width=520,height=650,scrollbars=yes,resizable=yes',
      );
      if (!popup) {
        setSsoBusy('');
        setAuthErr('Popup was blocked by your browser. Please allow popups and try again.');
        return;
      }
      const timer = window.setInterval(() => {
        if (popup.closed) {
          window.clearInterval(timer);
          setSsoBusy((curr) => (curr === provider ? '' : curr));
        }
      }, 600);
    } catch {
      setSsoBusy('');
      setAuthErr('Could not initiate Seller SSO sign-in.');
    }
  }

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthErr('');
    setAuthBusy(true);
    try {
      const endpoint = mode === 'login' ? '/api/vendors/login' : '/api/vendors/register';
      const payload =
        mode === 'login'
          ? {email, password, rememberMe}
          : {
              storeName,
              ownerName,
              email,
              phone,
              password,
              description,
              gstNumber,
              panNumber,
              bankAccountNumber,
              bankIfscCode,
              payoutUpiOrBank,
              rememberMe,
            };
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {token?: string; vendor?: VendorProfile; error?: string};
      if (!res.ok || !data.vendor) {
        setAuthErr(data.error || 'Could not authenticate seller account.');
        return;
      }
      const tok = data.token || '';
      setVendorToken(tok);
      setVendor(data.vendor);
      setPassword('');
      await loadVendorDashboard(tok);
    } catch {
      setAuthErr('Network error connecting to Seller Portal.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSellerLogout() {
    await fetch('/api/vendors/logout', {method: 'POST', credentials: 'include'}).catch(() => {});
    setVendorToken('');
    setVendor(null);
    setMyProducts([]);
    setOrderSplits([]);
    setPayouts([]);
  }

  async function uploadAsset(file: File, onUrl: (url: string) => void) {
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch('/api/upload', {method: 'POST', body: fd});
      const data = (await res.json()) as {url?: string; error?: string};
      if (res.ok && data.url) {
        onUrl(data.url);
      } else {
        setProdErr(data.error || 'Upload failed.');
      }
    } finally {
      setUploadingImg(false);
    }
  }

  function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void uploadAsset(file, setProdImageUrl);
  }

  async function handleAddSellerProduct(e: FormEvent) {
    e.preventDefault();
    setProdMsg('');
    setProdErr('');
    setSubmittingProd(true);
    try {
      const res = await fetch('/api/vendors/products', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          name: prodName,
          sku: prodSku || undefined,
          category: prodCategory,
          regularPrice: Number(prodRegularPrice),
          salePrice: Number(prodSalePrice),
          stock: Number(prodStock),
          imageUrl: prodImageUrl,
          shortDescription: prodShortDesc,
          description: prodShortDesc,
          sharedMasterProductId: prodSharedMasterId || undefined,
        }),
      });
      const data = (await res.json()) as {product?: Product; error?: string};
      if (!res.ok || !data.product) {
        setProdErr(data.error || 'Could not submit product.');
        return;
      }
      setProdName('');
      setProdSku('');
      setProdShortDesc('');
      setProdSharedMasterId('');
      setProdMsg(
        data.product.vendorApprovalStatus === 'pending'
          ? 'Product submitted and queued for admin approval.'
          : 'Product published to the storefront marketplace.',
      );
      await loadVendorDashboard(vendorToken);
    } catch {
      setProdErr('Network error while adding product.');
    } finally {
      setSubmittingProd(false);
    }
  }

  async function handleQuickStockAdjust(p: Product, newStock: number) {
    const res = await fetch(`/api/vendors/products/${encodeURIComponent(p.id)}`, {
      method: 'PUT',
      credentials: 'include',
      headers: authHeaders(true),
      body: JSON.stringify({stock: Math.max(0, newStock)}),
    });
    if (res.ok) await loadVendorDashboard(vendorToken);
  }

  async function handleDeleteProduct(id: string) {
    const res = await fetch(`/api/vendors/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: authHeaders(false),
    });
    if (res.ok) await loadVendorDashboard(vendorToken);
  }

  async function handleExportCsv() {
    const res = await fetch('/api/vendors/products/export-csv', {
      credentials: 'include',
      headers: authHeaders(false),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seller-${vendor?.slug || 'catalog'}-products.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportCsv() {
    if (!csvText.trim()) return;
    setCsvBusy(true);
    setProdMsg('');
    setProdErr('');
    try {
      const res = await fetch('/api/vendors/products/import-csv', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({csv: csvText}),
      });
      const data = (await res.json()) as {imported?: number; error?: string};
      if (!res.ok) {
        setProdErr(data.error || 'CSV import failed.');
        return;
      }
      setProdMsg(`Imported ${data.imported || 0} products from CSV.`);
      setCsvText('');
      setCsvOpen(false);
      await loadVendorDashboard(vendorToken);
    } finally {
      setCsvBusy(false);
    }
  }

  async function handleSaveFulfillment(orderNumber: string, split: VendorOrderSplitRow) {
    const draft = fulfillDrafts[orderNumber] || {
      status: split.fulfillmentStatus || 'pending',
      courier: split.courierName || '',
      tracking: split.trackingNumber || '',
    };
    const res = await fetch(
      `/api/vendors/orders/${encodeURIComponent(orderNumber)}/fulfillment`,
      {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          fulfillmentStatus: draft.status,
          courierName: draft.courier,
          trackingNumber: draft.tracking,
        }),
      },
    );
    if (res.ok) {
      setOrderMsg(`Updated tracking for ${orderNumber}.`);
      await loadVendorDashboard(vendorToken);
    }
  }

  async function handleRequestWithdrawal(e: FormEvent) {
    e.preventDefault();
    setWdrBusy(true);
    setWdrMsg('');
    setWdrErr('');
    try {
      const res = await fetch('/api/vendors/withdrawals', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          amount: Number(wdrAmount),
          gatewayMethod: wdrGateway,
          accountDetails: wdrAccount,
        }),
      });
      const data = (await res.json()) as {withdrawal?: VendorWithdrawalRequest; error?: string};
      if (!res.ok || !data.withdrawal) {
        setWdrErr(data.error || 'Could not submit withdrawal request.');
        return;
      }
      setWdrMsg(`Withdrawal request of ₹${data.withdrawal.amount} submitted (${data.withdrawal.gatewayMethod}).`);
      await loadVendorDashboard(vendorToken);
    } finally {
      setWdrBusy(false);
    }
  }

  async function handleSaveVendorSettings(e: FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg('');
    setSettingsErr('');
    try {
      const res = await fetch('/api/vendors/settings', {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          storeName: brandStoreName,
          description: brandDesc,
          returnPolicy: brandReturnPolicy,
          responseTimeLabel: brandResponseTime,
          logoUrl: brandLogoUrl,
          bannerUrl: brandBannerUrl,
          vacationMode: brandVacationMode,
          vacationMessage: brandVacationMsg,
          socialLinks: {
            instagram: brandIg,
            facebook: brandFb,
            youtube: brandYt,
            website: brandWeb,
          },
          gstNumber: brandGst,
          panNumber: brandPan,
          bankAccountNumber: brandBankAcc,
          bankIfscCode: brandIfsc,
          kycDocumentUrl: brandKycDoc,
          payoutUpiOrBank: brandPayoutUpi,
          shippingSettings: {
            zonesLabel: shipZones,
            flatRateInr: Number(shipFlatRate || 0),
            perKgRateInr: Number(shipPerKgRate || 0),
            freeShippingThresholdInr: Number(shipFreeOver || 0),
            estimatedDays: shipEstDays,
          },
        }),
      });
      const data = (await res.json()) as {vendor?: VendorProfile; error?: string};
      if (!res.ok || !data.vendor) {
        setSettingsErr(data.error || 'Could not save store settings.');
        return;
      }
      setSettingsMsg('Store branding, shipping & KYC profile saved.');
      await loadVendorDashboard(vendorToken);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleCreateCoupon(e: FormEvent) {
    e.preventDefault();
    setCpnMsg('');
    setCpnErr('');
    const res = await fetch('/api/vendors/coupons', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(true),
      body: JSON.stringify({
        code: cpnCode,
        discountType: cpnType,
        amount: Number(cpnAmount),
        minSpend: Number(cpnMinSpend),
        freeShipping: cpnFreeShip,
        description: cpnDesc,
      }),
    });
    const data = (await res.json()) as {coupon?: Coupon; error?: string};
    if (!res.ok || !data.coupon) {
      setCpnErr(data.error || 'Could not create store coupon.');
      return;
    }
    setCpnCode('');
    setCpnDesc('');
    setCpnMsg(`Store coupon ${data.coupon.code} activated for your products.`);
    await loadVendorDashboard(vendorToken);
  }

  async function handleDeleteCoupon(id: string) {
    const res = await fetch(`/api/vendors/coupons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: authHeaders(false),
    });
    if (res.ok) await loadVendorDashboard(vendorToken);
  }

  async function handleReplyQuestion(id: string) {
    const answer = (qnaReplyDrafts[id] || '').trim();
    if (!answer) return;
    const res = await fetch(`/api/vendors/questions/${encodeURIComponent(id)}/reply`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(true),
      body: JSON.stringify({answer}),
    });
    if (res.ok) {
      setSupportMsg('Published reply to customer product question.');
      await loadVendorDashboard(vendorToken);
    }
  }

  async function handleReplyInquiry(id: string) {
    const reply = (inqReplyDrafts[id] || '').trim();
    if (!reply) return;
    const res = await fetch(`/api/vendors/inquiries/${encodeURIComponent(id)}/reply`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(true),
      body: JSON.stringify({reply}),
    });
    if (res.ok) {
      setSupportMsg('Reply sent to buyer inquiry.');
      await loadVendorDashboard(vendorToken);
    }
  }

  async function handleRespondDispute(id: string) {
    const response = (dspReplyDrafts[id] || '').trim();
    if (!response) return;
    const res = await fetch(`/api/vendors/disputes/${encodeURIComponent(id)}/respond`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(true),
      body: JSON.stringify({response}),
    });
    if (res.ok) {
      setSupportMsg('Submitted seller response to RMA Dispute Center.');
      await loadVendorDashboard(vendorToken);
    }
  }

  // LOGGED-OUT VIEW: Custom Login Panel Theme + Login / KYC Registration
  if (!vendor) {
    const activeVendorTheme = vendorLoginTheme || DEFAULT_LOGIN_PANELS_CONFIG.vendor;
    return (
      <LoginPanelThemedShell
        config={activeVendorTheme}
        websiteName={websiteName || 'Petals Crystal Store'}
      >
        <div className="w-full space-y-5">
        {/* Become a Seller Value Proposition Column (compact summary) */}
        <section className="hidden">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E8C67A]">
            Become a Marketplace Seller
          </p>
          <h2 className="font-display text-3xl font-semibold leading-tight">
            Launch Your Dedicated Storefront &amp; Sell Directly to Devotees Worldwide
          </h2>
          <p className="text-xs text-[#E4D9C8] leading-relaxed">
            Built for artisans, publishers, and specialty merchants with independent inventory, automated sub-order commission splits, and direct customer engagement.
          </p>
          <ul className="space-y-3 text-xs text-[#FAF7F2]/90 pt-2 border-t border-white/15">
            <li className="flex items-start gap-2.5">
              <Store className="w-4 h-4 text-[#E8C67A] shrink-0 mt-0.5" />
              <span><strong>Dedicated Storefront URL:</strong> Showcase your logo, banner, catalog, store policies &amp; seller ratings.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Package className="w-4 h-4 text-[#E8C67A] shrink-0 mt-0.5" />
              <span><strong>Catalog &amp; Bulk CSV Tools:</strong> List standalone SKUs or attach competitive offers onto shared master products.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Printer className="w-4 h-4 text-[#E8C67A] shrink-0 mt-0.5" />
              <span><strong>Split Sub-Orders &amp; Packing Slips:</strong> Print packing slips and push tracking numbers per order split.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Wallet className="w-4 h-4 text-[#E8C67A] shrink-0 mt-0.5" />
              <span><strong>Transparent Ledger &amp; Withdrawals:</strong> Request payouts via Bank Transfer, UPI, Stripe, Razorpay, or PayPal.</span>
            </li>
          </ul>
          <button
            type="button"
            onClick={() => {
              setAuthErr('');
              setMode('register');
            }}
            className="w-full py-2.5 text-xs font-semibold bg-[#B58938] hover:bg-[#9A6F26] text-[#1F1A16] rounded-md cursor-pointer"
          >
            Start Seller Onboarding &amp; KYC
          </button>
        </section>

        {/* Auth Card */}
        <div className="lg:col-span-7 bg-white border border-[#E4D9C8] rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-[#F3ECE1] border border-[#E4D9C8] flex items-center justify-center text-[#7A241D]">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                {mode === 'login' ? 'Seller Partner Sign In' : 'Become a Seller — Register Store'}
              </h2>
              <p className="text-xs text-[#6B5E52]">
                Submit KYC tax IDs, bank details, and manage products &amp; payouts from one dashboard.
              </p>
            </div>
          </div>

          <div className="flex border border-[#E4D9C8] rounded-lg p-1 bg-[#FAF7F2]">
            <button
              type="button"
              onClick={() => {
                setAuthErr('');
                setMode('login');
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                mode === 'login' ? 'bg-[#1F1A16] text-white' : 'text-[#6B5E52]'
              }`}
            >
              Seller Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthErr('');
                setMode('register');
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                mode === 'register' ? 'bg-[#1F1A16] text-white' : 'text-[#6B5E52]'
              }`}
            >
              Become a Seller
            </button>
          </div>

          {OAUTH_PROVIDER_META.some((p) => ssoEnabledMap[p.id] === true) && (
            <SsoButtonsGrid
              enabledMap={ssoEnabledMap}
              busyProvider={ssoBusy}
              onSelectProvider={(prov) => void startVendorOAuthPopup(prov)}
              actionPrefix="Continue with"
            />
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Shop / Brand Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Kashi Craft Collective"
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Owner Full Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="Rameshwar Tiwari"
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Mobile Phone
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      UPI ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={payoutUpiOrBank}
                      onChange={(e) => setPayoutUpiOrBank(e.target.value)}
                      placeholder="seller@upi"
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      GSTIN (KYC Tax ID)
                    </label>
                    <input
                      type="text"
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value)}
                      placeholder="09ABCDE1234F1Z5"
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      PAN Number
                    </label>
                    <input
                      type="text"
                      value={panNumber}
                      onChange={(e) => setPanNumber(e.target.value)}
                      placeholder="ABCDE1234F"
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      Bank Account Number
                    </label>
                    <input
                      type="text"
                      value={bankAccountNumber}
                      onChange={(e) => setBankAccountNumber(e.target.value)}
                      placeholder="Account # for payouts"
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                      IFSC / Routing Code
                    </label>
                    <input
                      type="text"
                      value={bankIfscCode}
                      onChange={(e) => setBankIfscCode(e.target.value)}
                      placeholder="SBIN0001234"
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                    Workshop / Business Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Authentic Kumbakonam brass crafts and certified Rudraksha"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Seller Email *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seller@workshop.in"
                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Password *</label>
                <input
                  required
                  type="password"
                  minLength={mode === 'register' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-[#4A3F35] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="mt-0.5 accent-[#7A241D]"
              />
              <span>
                <strong>Remember me for 1 month</strong> (otherwise stays signed in 1 week via persistent cookie)
              </span>
            </label>

            {authErr && (
              <p className="text-xs text-[#7A241D] bg-[#7A241D]/10 px-3 py-2 rounded font-medium">
                {authErr}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-10 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
            >
              {authBusy
                ? 'Processing...'
                : mode === 'login'
                  ? 'Sign In to Vendor Dashboard'
                  : 'Register Seller Account & Submit KYC'}
            </button>
          </form>
        </div>
        </div>
      </LoginPanelThemedShell>
    );
  }

  const effectiveCommissionRate =
    typeof vendor.commissionPercent === 'number'
      ? vendor.commissionPercent
      : multiConfig?.defaultCommissionPercent ?? 12;
  const activePlan = (multiConfig?.membershipPlans || []).find(
    (p) => p.id === vendor.membershipPlanId,
  );
  const topSellerProducts = [...myProducts].slice(0, 5);

  const tabs: Array<{key: SellerTabKey; label: string; icon: typeof BarChart3}> = [
    {key: 'overview', label: 'Overview', icon: BarChart3},
    {key: 'products', label: `Products (${myProducts.length})`, icon: Package},
    {key: 'orders', label: `Orders (${orderSplits.length})`, icon: Printer},
    {key: 'withdrawals', label: 'Withdrawals & Finance', icon: Wallet},
    {key: 'shipping', label: 'Shipping Settings', icon: Truck},
    {key: 'branding', label: 'Store & KYC', icon: Palette},
    {key: 'coupons', label: `Coupons (${myCoupons.length})`, icon: Tag},
    {
      key: 'support',
      label: `Inquiries, Q&A & RMA (${myQuestions.filter((q) => !q.answer).length + myInquiries.filter((i) => i.status === 'open').length + myDisputes.filter((d) => d.status === 'open').length})`,
      icon: MessageSquare,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Vendor Header Card */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#F3ECE1] border border-[#E4D9C8] overflow-hidden flex items-center justify-center text-[#7A241D] shrink-0">
            {vendor.logoUrl ? (
              <ResilientImage src={vendor.logoUrl} alt={vendor.storeName} className="w-full h-full object-cover" />
            ) : (
              <Store className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                {vendor.storeName}
              </h2>
              {vendor.kycStatus === 'verified' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E6F40]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>KYC Verified</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B5E52] tabular-nums">
              {vendor.ownerName} · Status: <strong className="uppercase text-[#7A241D]">{vendor.status}</strong> ·
              Plan: <strong>{activePlan?.name || 'Standard'}</strong> · Commission: <strong>{effectiveCommissionRate}%</strong>
              {vendor.vacationMode ? ' · VACATION MODE ON' : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onVisitStorefront && vendor.status === 'active' && (
            <button
              type="button"
              onClick={() => onVisitStorefront(vendor.slug)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F3ECE1] border border-[#CDBEAA] rounded-md text-[#1F1A16] hover:border-[#7A241D] cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Storefront</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleSellerLogout()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#CDBEAA] rounded-md text-[#1F1A16] hover:border-[#7A241D] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 8-Tab Navigation Strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#7A241D] text-white'
                  : 'bg-white border border-[#E4D9C8] text-[#4A3F35] hover:border-[#9A6F26]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW / ANALYTICS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
              <p className="text-xs text-[#6B5E52]">Gross Marketplace Sales</p>
              <p className="text-xl font-bold text-[#1F1A16] tabular-nums mt-1">
                {formatCurrency(vendor.totalSales || 0, currency, rates)}
              </p>
              <p className="text-[11px] text-[#6B5E52] mt-0.5 tabular-nums">
                {orderSplits.length} sub-orders fulfilled
              </p>
            </div>
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
              <p className="text-xs text-[#6B5E52]">Available Withdrawable</p>
              <p className="text-xl font-bold text-[#2E6F40] tabular-nums mt-1">
                {formatCurrency(balances.availableBalanceInr, currency, rates)}
              </p>
              <p className="text-[11px] text-[#6B5E52] mt-0.5 tabular-nums">
                Held (Return Window): {formatCurrency(balances.heldBalanceInr, currency, rates)}
              </p>
            </div>
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
              <p className="text-xs text-[#6B5E52]">Platform Commission Deducted</p>
              <p className="text-xl font-bold text-[#7A241D] tabular-nums mt-1">
                {formatCurrency(vendor.totalCommissionEarned || 0, currency, rates)}
              </p>
              <p className="text-[11px] text-[#6B5E52] mt-0.5 tabular-nums">
                Rate: {effectiveCommissionRate}% · Paid Out: {formatCurrency(vendor.totalPaidOut || 0, currency, rates)}
              </p>
            </div>
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
              <p className="text-xs text-[#6B5E52]">Catalog Quota Used</p>
              <p className="text-xl font-bold text-[#1F1A16] tabular-nums mt-1">
                {myProducts.length} / {activePlan?.maxProducts || '∞'} SKUs
              </p>
              <p className="text-[11px] text-[#6B5E52] mt-0.5">
                {activePlan?.name || 'Free Tier'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                Recent Sub-Orders
              </h3>
              {orderSplits.length === 0 ? (
                <p className="text-xs text-[#6B5E52]">No incoming customer orders yet.</p>
              ) : (
                <div className="divide-y divide-[#F3ECE1]">
                  {orderSplits.slice(0, 6).map((sp, i) => (
                    <div key={`${sp.orderNumber}-${i}`} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-mono-tabular font-semibold text-[#1F1A16]">
                          {sp.orderNumber} {sp.customerName ? `· ${sp.customerName}` : ''}
                        </p>
                        <p className="text-[11px] text-[#6B5E52]">
                          Fulfillment: <strong className="uppercase">{sp.fulfillmentStatus || 'pending'}</strong>
                        </p>
                      </div>
                      <span className="font-bold text-[#2E6F40] tabular-nums">
                        +{formatCurrency(sp.netSellerEarnings, currency, rates)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                Top Storefront Offerings
              </h3>
              {topSellerProducts.length === 0 ? (
                <p className="text-xs text-[#6B5E52]">Add products in the Products tab to get started.</p>
              ) : (
                <div className="space-y-2.5">
                  {topSellerProducts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ResilientImage
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-9 h-9 rounded object-contain shrink-0 bg-[#F3ECE1]"
                        />
                        <span className="truncate font-semibold text-[#1F1A16]">{p.name}</span>
                      </div>
                      <span className="tabular-nums font-bold text-[#7A241D] shrink-0">
                        {formatCurrency(p.salePrice, currency, rates)} · {p.stock} left
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS & BULK CSV */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#7A241D]" />
                <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                  Add Product / Offer
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleExportCsv()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#CDBEAA] rounded bg-[#FAF7F2] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCsvOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#CDBEAA] rounded bg-[#FAF7F2] cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Bulk CSV Import</span>
                </button>
              </div>
            </div>

            {csvOpen && (
              <div className="p-4 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] space-y-3">
                <p className="text-xs font-semibold text-[#1F1A16]">
                  Paste CSV rows with columns: <code>sku,name,category,regularPrice,salePrice,stock,weightOrSize,shortDescription,imageUrl,sharedMasterProductId</code>
                </p>
                <textarea
                  rows={5}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder="sku,name,category,regularPrice,salePrice,stock&#10;VND-01,Kashi Brass Kalash,Brass Idols,1400,990,20"
                  className="w-full p-2.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={csvBusy}
                    onClick={() => void handleImportCsv()}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer"
                  >
                    {csvBusy ? 'Importing...' : 'Run CSV Import'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCsvOpen(false)}
                    className="px-3 py-2 text-xs text-[#6B5E52] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {vendor.status !== 'active' ? (
              <p className="text-xs text-[#9A6F26] bg-[#FFF8EC] border border-[#DFC48C] p-3 rounded-lg">
                Your seller store is currently <strong>{vendor.status}</strong>. Once approved by an administrator, you can publish products here.
              </p>
            ) : (
              <form onSubmit={handleAddSellerProduct} className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5">
                  <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">Product Title *</label>
                  <input
                    required
                    type="text"
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Handcrafted Brass Aarti Lamp"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">Category</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  >
                    {(categories.length > 0 ? categories : ['Rudraksha', 'Brass Idols', 'Sacred Malas']).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">Sale Price (INR)</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={prodSalePrice}
                    onChange={(e) => setProdSalePrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">Stock Qty</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">Regular MRP (INR)</label>
                  <input
                    type="number"
                    min={1}
                    value={prodRegularPrice}
                    onChange={(e) => setProdRegularPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">SKU Code</label>
                  <input
                    type="text"
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                    placeholder="Auto-generated if empty"
                    className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                {multiConfig?.sharedCatalogEnabled !== false && masterCatalog.length > 0 && (
                  <div className="md:col-span-6">
                    <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                      Shared Catalog Master Product (Optional Multi-Vendor Offer)
                    </label>
                    <select
                      value={prodSharedMasterId}
                      onChange={(e) => setProdSharedMasterId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    >
                      <option value="">Standalone Unique Product</option>
                      {masterCatalog.map((m) => (
                        <option key={m.id} value={m.id}>
                          Offer on: {m.name} (Base ₹{m.salePrice})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="md:col-span-8 flex flex-wrap items-end gap-2">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">Product Image URL</label>
                    <input
                      type="text"
                      value={prodImageUrl}
                      onChange={(e) => setProdImageUrl(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#F3ECE1] border border-[#CDBEAA] rounded cursor-pointer">
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>{uploadingImg ? 'Uploading...' : 'Upload'}</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageUpload} className="sr-only" />
                  </label>
                </div>
                <div className="md:col-span-9">
                  <input
                    type="text"
                    value={prodShortDesc}
                    onChange={(e) => setProdShortDesc(e.target.value)}
                    placeholder="Short description, weight, origin & craftsmanship details..."
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div className="md:col-span-3">
                  <button
                    type="submit"
                    disabled={submittingProd}
                    className="w-full h-9 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
                  >
                    {submittingProd ? 'Submitting...' : 'Submit Listing'}
                  </button>
                </div>
              </form>
            )}

            {prodMsg && (
              <p className="text-xs text-[#2E6F40] bg-[#2E6F40]/10 px-3 py-2 rounded font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{prodMsg}</span>
              </p>
            )}
            {prodErr && <p className="text-xs text-[#7A241D] bg-[#7A241D]/10 px-3 py-2 rounded font-medium">{prodErr}</p>}
          </div>

          <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4D9C8] bg-[#FAF7F2] flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
                Inventory &amp; Listings ({myProducts.length})
              </h3>
            </div>
            {myProducts.length === 0 ? (
              <p className="p-6 text-xs text-[#6B5E52]">No products added yet.</p>
            ) : (
              <div className="divide-y divide-[#F3ECE1]">
                {myProducts.map((p) => (
                  <div key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ResilientImage src={p.imageUrl} alt={p.name} className="w-12 h-12 rounded object-contain bg-[#F3ECE1] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1F1A16] truncate">{p.name}</p>
                        <p className="text-[11px] text-[#6B5E52] tabular-nums">
                          {p.sku} · {formatCurrency(p.salePrice, currency, rates)} · Approval:{' '}
                          <strong className="uppercase">{p.vendorApprovalStatus || 'approved'}</strong>
                          {p.sharedMasterProductId ? ' · Shared Catalog Offer' : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] text-[#6B5E52]">Stock:</label>
                      <input
                        type="number"
                        min={0}
                        defaultValue={p.stock}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val !== p.stock) void handleQuickStockAdjust(p, val);
                        }}
                        className="w-16 px-2 py-1 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(p.id)}
                        aria-label="Delete product"
                        className="p-1.5 text-[#7A241D] hover:bg-[#7A241D]/10 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS, FULFILLMENT & PACKING SLIP */}
      {activeTab === 'orders' && (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
              Sub-Orders &amp; Dispatch Fulfillment ({orderSplits.length})
            </h3>
            {orderMsg && <span className="text-xs font-semibold text-[#2E6F40]">{orderMsg}</span>}
          </div>

          {orderSplits.length === 0 ? (
            <p className="text-xs text-[#6B5E52]">No sub-orders containing your store&apos;s items yet.</p>
          ) : (
            <div className="space-y-3">
              {orderSplits.map((sp, i) => {
                const draft = fulfillDrafts[sp.orderNumber] || {
                  status: sp.fulfillmentStatus || 'pending',
                  courier: sp.courierName || '',
                  tracking: sp.trackingNumber || '',
                };
                return (
                  <div key={`${sp.orderNumber}-${i}`} className="border border-[#E4D9C8] rounded-lg p-4 space-y-3 bg-[#FAF7F2]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono-tabular text-xs font-bold text-[#1F1A16]">
                          {sp.orderNumber} {sp.subOrderId ? `(${sp.subOrderId})` : ''} · {sp.customerName || 'Customer'}
                        </p>
                        <p className="text-[11px] text-[#6B5E52]">
                          {sp.shippingCity}, {sp.shippingState} {sp.shippingPinCode} · Gross {formatCurrency(sp.grossAmount, currency, rates)} · Net {formatCurrency(sp.netSellerEarnings, currency, rates)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPackingSlipOrder(sp)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-[#CDBEAA] rounded hover:border-[#7A241D] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Packing Slip</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setFulfillDrafts((p) => ({
                            ...p,
                            [sp.orderNumber]: {...draft, status: e.target.value},
                          }))
                        }
                        className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                      >
                        <option value="pending">Pending Pack</option>
                        <option value="packed">Packed &amp; Ready</option>
                        <option value="shipped">Shipped / Dispatched</option>
                        <option value="delivered">Delivered</option>
                      </select>
                      <input
                        type="text"
                        value={draft.courier}
                        onChange={(e) =>
                          setFulfillDrafts((p) => ({
                            ...p,
                            [sp.orderNumber]: {...draft, courier: e.target.value},
                          }))
                        }
                        placeholder="Courier partner (Delhivery / Blue Dart)"
                        className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                      />
                      <input
                        type="text"
                        value={draft.tracking}
                        onChange={(e) =>
                          setFulfillDrafts((p) => ({
                            ...p,
                            [sp.orderNumber]: {...draft, tracking: e.target.value},
                          }))
                        }
                        placeholder="AWB / Tracking #"
                        className="px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveFulfillment(sp.orderNumber, sp)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
                      >
                        Update Tracking
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: WITHDRAWALS & FINANCE */}
      {activeTab === 'withdrawals' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleRequestWithdrawal} className="lg:col-span-5 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#7A241D]" />
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">Request Payout Withdrawal</h3>
            </div>
            <div className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] text-xs space-y-1 tabular-nums">
              <p>Available Balance: <strong className="text-[#2E6F40]">{formatCurrency(balances.availableBalanceInr, currency, rates)}</strong></p>
              <p>Held in Return Window ({multiConfig?.returnWindowHoldDays ?? 7} days): <strong>{formatCurrency(balances.heldBalanceInr, currency, rates)}</strong></p>
              <p>Minimum Threshold: <strong>₹{multiConfig?.minWithdrawalAmountInr ?? 500}</strong></p>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Withdrawal Amount (INR) *</label>
              <input
                required
                type="number"
                min={multiConfig?.minWithdrawalAmountInr ?? 500}
                value={wdrAmount}
                onChange={(e) => setWdrAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Payout Method</label>
              <select
                value={wdrGateway}
                onChange={(e) => setWdrGateway(e.target.value as PayoutGatewayMethod)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              >
                {(multiConfig?.enabledPayoutGateways || ['bank_transfer', 'upi', 'razorpay_route', 'stripe_connect', 'paypal']).map((g) => (
                  <option key={g} value={g}>{g.replace(/_/g, ' ').toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Bank / UPI / Account Reference</label>
              <input
                required
                type="text"
                value={wdrAccount}
                onChange={(e) => setWdrAccount(e.target.value)}
                placeholder="UPI ID or Bank Acct + IFSC"
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            {wdrMsg && <p className="text-xs text-[#2E6F40] font-medium">{wdrMsg}</p>}
            {wdrErr && <p className="text-xs text-[#7A241D] font-medium">{wdrErr}</p>}
            <button
              type="submit"
              disabled={wdrBusy}
              className="w-full py-2.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
            >
              {wdrBusy ? 'Submitting...' : 'Submit Withdrawal Request'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#1F1A16] mb-2">
                Withdrawal Requests ({withdrawals.length})
              </h3>
              {withdrawals.length === 0 ? (
                <p className="text-xs text-[#6B5E52]">No withdrawal requests submitted yet.</p>
              ) : (
                <div className="divide-y divide-[#F3ECE1]">
                  {withdrawals.map((w) => (
                    <div key={w.id} className="py-2.5 flex items-center justify-between text-xs tabular-nums">
                      <div>
                        <p className="font-semibold text-[#1F1A16]">
                          ₹{w.amount} · {w.gatewayMethod.replace(/_/g, ' ').toUpperCase()}
                        </p>
                        <p className="text-[11px] text-[#6B5E52]">
                          {w.accountDetails} · {new Date(w.createdAt).toLocaleDateString('en-IN')}
                        </p>
                      </div>
                      <span className="uppercase font-semibold text-[#7A241D]">{w.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#E4D9C8]">
              <h3 className="font-display text-lg font-semibold text-[#1F1A16] flex items-center gap-1.5 mb-2">
                <Coins className="w-4 h-4 text-[#9A6F26]" />
                <span>Disbursed Payouts &amp; Commission Invoices ({payouts.length})</span>
              </h3>
              {payouts.length === 0 ? (
                <p className="text-xs text-[#6B5E52]">No settled payouts yet.</p>
              ) : (
                <div className="divide-y divide-[#F3ECE1]">
                  {payouts.map((pay) => (
                    <div key={pay.id} className="py-2 flex items-center justify-between text-xs tabular-nums">
                      <div>
                        <p className="font-semibold">{pay.invoiceNumber || pay.reference} · Ref: {pay.reference}</p>
                        <p className="text-[11px] text-[#6B5E52]">{new Date(pay.createdAt).toLocaleDateString('en-IN')}</p>
                      </div>
                      <strong className="text-[#2E6F40]">{formatCurrency(pay.amount, currency, rates)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SHIPPING SETTINGS */}
      {activeTab === 'shipping' && (
        <form onSubmit={handleSaveVendorSettings} className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 max-w-2xl">
          <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
            Store-Specific Shipping Rules
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Serviceable Shipping Zones Label</label>
              <input
                type="text"
                value={shipZones}
                onChange={(e) => setShipZones(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Flat Rate (INR)</label>
              <input
                type="number"
                min={0}
                value={shipFlatRate}
                onChange={(e) => setShipFlatRate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Per Kg Weight Rate (INR)</label>
              <input
                type="number"
                min={0}
                value={shipPerKgRate}
                onChange={(e) => setShipPerKgRate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Free Shipping Over (INR)</label>
              <input
                type="number"
                min={0}
                value={shipFreeOver}
                onChange={(e) => setShipFreeOver(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Estimated Delivery Time</label>
              <input
                type="text"
                value={shipEstDays}
                onChange={(e) => setShipEstDays(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
          </div>
          {settingsMsg && <p className="text-xs text-[#2E6F40] font-medium">{settingsMsg}</p>}
          {settingsErr && <p className="text-xs text-[#7A241D] font-medium">{settingsErr}</p>}
          <button
            type="submit"
            disabled={savingSettings}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer"
          >
            {savingSettings ? 'Saving...' : 'Save Shipping Rules'}
          </button>
        </form>
      )}

      {/* TAB 6: STORE BRANDING, POLICIES, VACATION & KYC */}
      {activeTab === 'branding' && (
        <form onSubmit={handleSaveVendorSettings} className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
            Storefront Branding, Policies &amp; KYC Verification
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Store Display Name</label>
              <input
                type="text"
                value={brandStoreName}
                onChange={(e) => setBrandStoreName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Response Time Badge</label>
              <input
                type="text"
                value={brandResponseTime}
                onChange={(e) => setBrandResponseTime(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">Store Bio / Craft Description</label>
              <textarea
                rows={2}
                value={brandDesc}
                onChange={(e) => setBrandDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">Return &amp; Cancellation Policy</label>
              <textarea
                rows={2}
                value={brandReturnPolicy}
                onChange={(e) => setBrandReturnPolicy(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-xs font-semibold mb-1">Store Logo URL</label>
                <input
                  type="text"
                  value={brandLogoUrl}
                  onChange={(e) => setBrandLogoUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <label className="px-3 py-2 text-xs font-semibold bg-[#F3ECE1] border border-[#CDBEAA] rounded cursor-pointer">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadAsset(f, setBrandLogoUrl);
                  }}
                  className="sr-only"
                />
              </label>
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-xs font-semibold mb-1">Store Banner URL</label>
                <input
                  type="text"
                  value={brandBannerUrl}
                  onChange={(e) => setBrandBannerUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <label className="px-3 py-2 text-xs font-semibold bg-[#F3ECE1] border border-[#CDBEAA] rounded cursor-pointer">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadAsset(f, setBrandBannerUrl);
                  }}
                  className="sr-only"
                />
              </label>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Instagram URL</label>
              <input type="url" value={brandIg} onChange={(e) => setBrandIg(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Website URL</label>
              <input type="url" value={brandWeb} onChange={(e) => setBrandWeb(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">GSTIN</label>
              <input type="text" value={brandGst} onChange={(e) => setBrandGst(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">PAN Number</label>
              <input type="text" value={brandPan} onChange={(e) => setBrandPan(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Bank Account Number</label>
              <input type="text" value={brandBankAcc} onChange={(e) => setBrandBankAcc(e.target.value)} className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">IFSC Code / Payout UPI</label>
              <input type="text" value={brandIfsc || brandPayoutUpi} onChange={(e) => { setBrandIfsc(e.target.value); setBrandPayoutUpi(e.target.value); }} className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
            <div className="md:col-span-2 p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={brandVacationMode}
                  onChange={(e) => setBrandVacationMode(e.target.checked)}
                  className="accent-[#7A241D]"
                />
                <span>Put Store in Vacation Mode (Displays holiday notice on storefront &amp; products)</span>
              </label>
              {brandVacationMode && (
                <input
                  type="text"
                  value={brandVacationMsg}
                  onChange={(e) => setBrandVacationMsg(e.target.value)}
                  placeholder="Orders placed now will dispatch on Monday..."
                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-white"
                />
              )}
            </div>
          </div>
          {settingsMsg && <p className="text-xs text-[#2E6F40] font-medium">{settingsMsg}</p>}
          {settingsErr && <p className="text-xs text-[#7A241D] font-medium">{settingsErr}</p>}
          <button
            type="submit"
            disabled={savingSettings}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer"
          >
            {savingSettings ? 'Saving...' : 'Save Branding, Policies & KYC'}
          </button>
        </form>
      )}

      {/* TAB 7: STORE-SCOPED COUPONS */}
      {activeTab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleCreateCoupon} className="lg:col-span-5 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
            <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
              Create Store-Scoped Promo Code
            </h3>
            <p className="text-xs text-[#6B5E52]">
              Discount codes created here automatically apply exclusively to your storefront&apos;s products.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Coupon Code *</label>
                <input
                  required
                  type="text"
                  value={cpnCode}
                  onChange={(e) => setCpnCode(e.target.value.toUpperCase())}
                  placeholder="FESTIVE15"
                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Discount Type</label>
                <select
                  value={cpnType}
                  onChange={(e) => setCpnType(e.target.value as 'percentage' | 'fixed_cart')}
                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed_cart">Flat Discount (₹)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Amount *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={cpnAmount}
                  onChange={(e) => setCpnAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Min Spend (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={cpnMinSpend}
                  onChange={(e) => setCpnMinSpend(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
            </div>
            <input
              type="text"
              value={cpnDesc}
              onChange={(e) => setCpnDesc(e.target.value)}
              placeholder="Promotion description"
              className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={cpnFreeShip}
                onChange={(e) => setCpnFreeShip(e.target.checked)}
                className="accent-[#7A241D]"
              />
              <span>Include Free Shipping</span>
            </label>
            {cpnMsg && <p className="text-xs text-[#2E6F40] font-medium">{cpnMsg}</p>}
            {cpnErr && <p className="text-xs text-[#7A241D] font-medium">{cpnErr}</p>}
            <button type="submit" className="w-full py-2.5 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer">
              Publish Store Coupon
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3">
            <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
              Active Store Coupons ({myCoupons.length})
            </h3>
            {myCoupons.length === 0 ? (
              <p className="text-xs text-[#6B5E52]">No store coupons active.</p>
            ) : (
              <div className="divide-y divide-[#F3ECE1]">
                {myCoupons.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-mono-tabular font-bold text-[#7A241D]">{c.code}</p>
                      <p className="text-[11px] text-[#6B5E52]">
                        {c.discountType === 'percentage' ? `${c.amount}% off` : `₹${c.amount} off`} · Min ₹{c.minSpend} · Used {c.usedCount}/{c.maxUses}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCoupon(c.id)}
                      className="p-1.5 text-[#7A241D] hover:bg-[#7A241D]/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 8: CUSTOMER INQUIRIES, PRODUCT Q&A & RMA DISPUTES */}
      {activeTab === 'support' && (
        <div className="space-y-6">
          {supportMsg && (
            <p className="text-xs text-[#2E6F40] bg-[#2E6F40]/10 px-3 py-2 rounded font-medium">{supportMsg}</p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Product Questions */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
              <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#7A241D]" />
                <span>Product Questions ({myQuestions.length})</span>
              </h3>
              {myQuestions.length === 0 ? (
                <p className="text-xs text-[#6B5E52]">No product questions submitted yet.</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {myQuestions.map((q) => (
                    <div key={q.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2 text-xs">
                      <p className="font-semibold text-[#1F1A16]">{q.productName}</p>
                      <p>&ldquo;{q.question}&rdquo; — <span className="text-[#6B5E52]">{q.customerName}</span></p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={qnaReplyDrafts[q.id] ?? q.answer ?? ''}
                          onChange={(e) => setQnaReplyDrafts((p) => ({...p, [q.id]: e.target.value}))}
                          placeholder="Write seller answer..."
                          className="flex-1 px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => void handleReplyQuestion(q.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Direct Buyer Inquiries */}
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
              <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#9A6F26]" />
                <span>Buyer Inquiries ({myInquiries.length})</span>
              </h3>
              {myInquiries.length === 0 ? (
                <p className="text-xs text-[#6B5E52]">No direct buyer inquiries yet.</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {myInquiries.map((inq) => (
                    <div key={inq.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2 text-xs">
                      <p className="font-semibold text-[#1F1A16]">{inq.subject} · {inq.customerName}</p>
                      <p className="text-[#4A3F35]">{inq.message}</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={inqReplyDrafts[inq.id] ?? inq.reply ?? ''}
                          onChange={(e) => setInqReplyDrafts((p) => ({...p, [inq.id]: e.target.value}))}
                          placeholder="Reply to buyer..."
                          className="flex-1 px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => void handleReplyInquiry(inq.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1F1A16] rounded cursor-pointer"
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RMA & Disputes */}
          <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
            <h3 className="font-display text-lg font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#7A241D]" />
              <span>RMA Returns &amp; Dispute Tickets ({myDisputes.length})</span>
            </h3>
            {myDisputes.length === 0 ? (
              <p className="text-xs text-[#6B5E52]">Zero open RMA or dispute tickets against your store.</p>
            ) : (
              <div className="space-y-3">
                {myDisputes.map((d) => (
                  <div key={d.id} className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2 text-xs">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-mono-tabular font-bold">{d.orderNumber} · {d.type.toUpperCase()} · Requested ₹{d.requestedAmount}</span>
                      <span className="uppercase font-semibold text-[#7A241D]">{d.status}</span>
                    </div>
                    <p>{d.reason}</p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={dspReplyDrafts[d.id] ?? d.vendorResponse ?? ''}
                        onChange={(e) => setDspReplyDrafts((p) => ({...p, [d.id]: e.target.value}))}
                        placeholder="Respond with replacement/refund proposal..."
                        className="flex-1 px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleRespondDispute(d.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer"
                      >
                        Submit Response
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* IN-PAGE PACKING SLIP PRINT MODAL (NO window.open / window.alert) */}
      {packingSlipOrder && (
        <PortalModal
          onClose={() => setPackingSlipOrder(null)}
          ariaLabel="Printable Packing Slip"
          zIndexClass="z-[9999]"
        >
          <div className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl w-full max-w-xl max-h-[90dvh] overflow-y-auto p-6 space-y-4 text-[#1F1A16]">
            <div className="flex items-center justify-between border-b border-[#E4D9C8] pb-3 print:hidden sticky top-0 bg-white z-10">
              <h3 className="font-display text-xl font-semibold">Packing Slip &amp; Dispatch Label</h3>
              <button
                type="button"
                onClick={() => setPackingSlipOrder(null)}
                aria-label="Close packing slip"
                className="p-1.5 rounded border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border border-[#1F1A16] rounded-lg p-5 space-y-4 text-xs">
              <div className="flex justify-between items-start border-b border-[#E4D9C8] pb-3">
                <div>
                  <p className="font-display text-xl font-bold">{vendor.storeName}</p>
                  <p className="text-[#6B5E52]">Marketplace Seller Dispatch Slip</p>
                  {vendor.gstNumber && <p className="font-mono-tabular">GSTIN: {vendor.gstNumber}</p>}
                </div>
                <div className="text-right font-mono-tabular">
                  <p className="font-bold text-sm">{packingSlipOrder.orderNumber}</p>
                  {packingSlipOrder.subOrderId && <p>Sub-Order: {packingSlipOrder.subOrderId}</p>}
                  <p>{new Date(packingSlipOrder.createdAt).toLocaleDateString('en-IN')}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#6B5E52]">Ship To</p>
                  <p className="font-semibold">{packingSlipOrder.customerName || 'Customer'}</p>
                  <p>{packingSlipOrder.shippingAddress}</p>
                  <p>{packingSlipOrder.shippingCity}, {packingSlipOrder.shippingState} {packingSlipOrder.shippingPinCode}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase text-[#6B5E52]">Courier &amp; Mode</p>
                  <p className="font-semibold">{packingSlipOrder.courierName || 'Standard Dispatch'}</p>
                  <p className="font-mono-tabular">AWB: {packingSlipOrder.trackingNumber || 'Pending AWB'}</p>
                  <p className="uppercase">{packingSlipOrder.paymentMethod || 'prepaid'}</p>
                </div>
              </div>

              <table className="w-full border-collapse border-t border-b border-[#E4D9C8] text-left">
                <thead>
                  <tr className="border-b border-[#E4D9C8] bg-[#FAF7F2]">
                    <th className="py-2 px-2">SKU</th>
                    <th className="py-2 px-2">Item</th>
                    <th className="py-2 px-2 text-right">Qty</th>
                    <th className="py-2 px-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(packingSlipOrder.items || []).map((it, idx) => (
                    <tr key={idx} className="border-b last:border-b-0 border-[#F3ECE1]">
                      <td className="py-2 px-2 font-mono-tabular">{it.sku}</td>
                      <td className="py-2 px-2">{it.productName} ({it.variantLabel})</td>
                      <td className="py-2 px-2 text-right tabular-nums">{it.quantity}</td>
                      <td className="py-2 px-2 text-right tabular-nums">₹{it.lineTotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Packing Slip</span>
              </button>
              <button
                type="button"
                onClick={() => setPackingSlipOrder(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#CDBEAA] rounded cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </PortalModal>
      )}
    </div>
  );
}
