import {
  CheckCircle2,
  Coins,
  LogOut,
  Package,
  Plus,
  Store,
  UploadCloud,
  Wallet,
} from 'lucide-react';
import {useCallback, useEffect, useState, type ChangeEvent, type FormEvent} from 'react';
import {
  formatCurrency,
  type CurrencyCode,
  type MultiSellerConfig,
  type OAuthProviderId,
  type OrderStatus,
  type OrderVendorSplit,
  type Product,
  type VendorPayoutRecord,
  type VendorProfile,
} from '../lib/storeTypes.ts';
import {OAUTH_PROVIDER_META} from '../lib/oauthMeta.ts';
import {ResilientImage} from './ResilientImage.tsx';
import {SsoButtonsGrid} from './SsoButtonsGrid.tsx';

interface SellerPortalPanelProps {
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  categories: string[];
}

interface VendorOrderSplitRow extends OrderVendorSplit {
  orderNumber: string;
  status: OrderStatus;
  createdAt: string;
}

export function SellerPortalPanel({currency, rates, categories}: SellerPortalPanelProps) {
  const [vendorToken, setVendorToken] = useState('');
  const [vendor, setVendor] = useState<VendorProfile | null>(null);
  const [multiConfig, setMultiConfig] = useState<MultiSellerConfig | null>(null);
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [orderSplits, setOrderSplits] = useState<VendorOrderSplitRow[]>([]);
  const [payouts, setPayouts] = useState<VendorPayoutRecord[]>([]);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [payoutUpiOrBank, setPayoutUpiOrBank] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState('');
  const [ssoEnabledMap, setSsoEnabledMap] = useState<Partial<Record<OAuthProviderId, boolean>>>({});
  const [ssoBusy, setSsoBusy] = useState<OAuthProviderId | ''>('');

  // New Product Form
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState(categories[0] || 'Rudraksha');
  const [prodRegularPrice, setProdRegularPrice] = useState('1499');
  const [prodSalePrice, setProdSalePrice] = useState('1051');
  const [prodStock, setProdStock] = useState('15');
  const [prodImageUrl, setProdImageUrl] = useState(
    '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
  );
  const [prodShortDesc, setProdShortDesc] = useState('');
  const [submittingProd, setSubmittingProd] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [prodMsg, setProdMsg] = useState('');
  const [prodErr, setProdErr] = useState('');

  const loadVendorDashboard = useCallback(async (tok: string) => {
    try {
      const res = await fetch('/api/vendors/me', {
        credentials: 'include',
        headers: tok ? {Authorization: `Bearer ${tok}`} : undefined,
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        vendor: VendorProfile;
        multiSellerConfig: MultiSellerConfig;
        products: Product[];
        orderSplits: VendorOrderSplitRow[];
        payouts: VendorPayoutRecord[];
      };
      setVendor(data.vendor);
      setMultiConfig(data.multiSellerConfig);
      setMyProducts(data.products || []);
      setOrderSplits(data.orderSplits || []);
      setPayouts(data.payouts || []);
    } catch {
      // ignore transient error
    }
  }, []);

  // Auto-restore 1-week / 1-month Seller session cookie & fetch enabled SSO providers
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

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setProdErr('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch('/api/upload', {method: 'POST', body: fd});
      const data = (await res.json()) as {url?: string; error?: string};
      if (res.ok && data.url) {
        setProdImageUrl(data.url);
      } else {
        setProdErr(data.error || 'Upload failed.');
      }
    } finally {
      setUploadingImg(false);
    }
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
        headers: {
          'Content-Type': 'application/json',
          ...(vendorToken && vendorToken !== 'cookie'
            ? {Authorization: `Bearer ${vendorToken}`}
            : {}),
        },
        body: JSON.stringify({
          name: prodName,
          category: prodCategory,
          regularPrice: Number(prodRegularPrice),
          salePrice: Number(prodSalePrice),
          stock: Number(prodStock),
          imageUrl: prodImageUrl,
          shortDescription: prodShortDesc,
          description: prodShortDesc,
        }),
      });
      const data = (await res.json()) as {product?: Product; error?: string};
      if (!res.ok || !data.product) {
        setProdErr(data.error || 'Could not submit product.');
        return;
      }
      setProdName('');
      setProdShortDesc('');
      setProdMsg(
        data.product.vendorApprovalStatus === 'pending'
          ? 'Product submitted and queued for admin approval.'
          : 'Product published to the storefront marketplace.',
      );
      await loadVendorDashboard(vendorToken === 'cookie' ? '' : vendorToken);
    } catch {
      setProdErr('Network error while adding product.');
    } finally {
      setSubmittingProd(false);
    }
  }

  if (!vendor) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-[#E4D9C8] rounded-xl p-7 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#F3ECE1] border border-[#E4D9C8] flex items-center justify-center text-[#7A241D]">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
              {mode === 'login' ? 'Seller Partner Sign In' : 'Apply as a Marketplace Seller'}
            </h2>
            <p className="text-xs text-[#6B5E52]">
              List products, track automatic commission splits, and view verified payouts.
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
            Register Store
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
                    Shop / Seller Brand Name *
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
                    UPI ID or Bank Account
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
                    GSTIN (Optional)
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
                    Workshop Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Authentic Kumbakonam brass crafts"
                    className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                  />
                </div>
              </div>
            </>
          )}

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

          <label className="flex items-start gap-2 text-xs text-[#4A3F35] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="mt-0.5 accent-[#7A241D]"
            />
            <span>
              <strong>Remember me for 1 month</strong> (unchecked sessions remain signed in for 1 week via persistent browser cookie)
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
                ? 'Sign In to Seller Portal'
                : 'Register Seller Account'}
          </button>
        </form>
      </div>
    );
  }

  const effectiveCommissionRate =
    typeof vendor.commissionPercent === 'number'
      ? vendor.commissionPercent
      : multiConfig?.defaultCommissionPercent ?? 12;
  const netEarnedTotal = Math.max(0, (vendor.totalSales || 0) - (vendor.totalCommissionEarned || 0));
  const pendingBalance = Math.max(0, netEarnedTotal - (vendor.totalPaidOut || 0));

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#F3ECE1] border border-[#E4D9C8] flex items-center justify-center text-[#7A241D]">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
              {vendor.storeName}
            </h2>
            <p className="text-xs text-[#6B5E52]">
              {vendor.ownerName} · {vendor.email} · Status:{' '}
              <strong className="uppercase text-[#7A241D]">{vendor.status}</strong> · Platform Commission:{' '}
              <strong className="tabular-nums">{effectiveCommissionRate}%</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleSellerLogout()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#CDBEAA] rounded-md text-[#1F1A16] hover:border-[#7A241D] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out Seller</span>
        </button>
      </div>

      {/* Seller Financial & Commission Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
          <p className="text-xs text-[#6B5E52]">Gross Product Sales</p>
          <p className="text-xl font-bold text-[#1F1A16] tabular-nums mt-1">
            {formatCurrency(vendor.totalSales || 0, currency, rates)}
          </p>
        </div>
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
          <p className="text-xs text-[#6B5E52]">Platform Commission ({effectiveCommissionRate}%)</p>
          <p className="text-xl font-bold text-[#7A241D] tabular-nums mt-1">
            {formatCurrency(vendor.totalCommissionEarned || 0, currency, rates)}
          </p>
        </div>
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
          <p className="text-xs text-[#6B5E52]">Net Seller Earnings</p>
          <p className="text-xl font-bold text-[#2E6F40] tabular-nums mt-1">
            {formatCurrency(netEarnedTotal, currency, rates)}
          </p>
        </div>
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-4">
          <p className="text-xs text-[#6B5E52]">Pending Payout Balance</p>
          <p className="text-xl font-bold text-[#1F1A16] tabular-nums mt-1">
            {formatCurrency(pendingBalance, currency, rates)}
          </p>
          <p className="text-[11px] text-[#6B5E52] tabular-nums mt-0.5">
            Paid: {formatCurrency(vendor.totalPaidOut || 0, currency, rates)}
          </p>
        </div>
      </div>

      {/* Add Seller Product */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#7A241D]" />
            <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
              List New Product in Marketplace
            </h3>
          </div>
          {multiConfig?.requireProductApproval && (
            <span className="text-[11px] text-[#6B5E52]">New listings require admin approval</span>
          )}
        </div>

        {vendor.status !== 'active' ? (
          <p className="text-xs text-[#9A6F26] bg-[#FFF8EC] border border-[#DFC48C] p-3 rounded-lg">
            Your seller store is currently <strong>{vendor.status}</strong>. Once approved by a store administrator, you can publish products here.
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
                {(categories.length > 0 ? categories : ['Rudraksha', 'Brass Idols', 'Sacred Malas']).map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ),
                )}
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
            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">Regular MRP (INR)</label>
              <input
                type="number"
                min={1}
                value={prodRegularPrice}
                onChange={(e) => setProdRegularPrice(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div className="md:col-span-8 flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                  Product Image URL
                </label>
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
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                  className="sr-only"
                />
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
        {prodErr && (
          <p className="text-xs text-[#7A241D] bg-[#7A241D]/10 px-3 py-2 rounded font-medium">
            {prodErr}
          </p>
        )}
      </div>

      {/* Seller Listings & Order Splits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4D9C8] bg-[#FAF7F2] flex items-center gap-2">
            <Package className="w-4 h-4 text-[#9A6F26]" />
            <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
              My Marketplace Products ({myProducts.length})
            </h3>
          </div>
          {myProducts.length === 0 ? (
            <p className="p-5 text-xs text-[#6B5E52]">No products submitted yet.</p>
          ) : (
            <div className="divide-y divide-[#F3ECE1] max-h-96 overflow-y-auto">
              {myProducts.map((p) => (
                <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ResilientImage
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-11 h-11 rounded object-cover bg-[#F3ECE1] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1F1A16] truncate">{p.name}</p>
                      <p className="text-[11px] text-[#6B5E52] tabular-nums">
                        {formatCurrency(p.salePrice, currency, rates)} · Stock {p.stock} · Approval:{' '}
                        <strong className="uppercase">{p.vendorApprovalStatus || 'approved'}</strong>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4D9C8] bg-[#FAF7F2] flex items-center gap-2">
            <Coins className="w-4 h-4 text-[#9A6F26]" />
            <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
              Commission Splits &amp; Payouts ({orderSplits.length})
            </h3>
          </div>
          <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
            {orderSplits.length === 0 ? (
              <p className="text-xs text-[#6B5E52]">No order splits recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#F3ECE1]">
                {orderSplits.map((sp, i) => (
                  <div key={`${sp.orderNumber}-${i}`} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-mono-tabular font-semibold text-[#1F1A16]">
                        {sp.orderNumber}
                      </p>
                      <p className="text-[11px] text-[#6B5E52]">
                        Gross {formatCurrency(sp.grossAmount, currency, rates)} · Commission {sp.commissionPercent}% ({formatCurrency(sp.commissionAmount, currency, rates)})
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-bold text-[#2E6F40]">
                        +{formatCurrency(sp.netSellerEarnings, currency, rates)}
                      </p>
                      <p className="text-[10px] uppercase text-[#6B5E52]">{sp.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {payouts.length > 0 && (
              <div className="pt-3 border-t border-[#E4D9C8] space-y-1.5">
                <p className="text-xs font-semibold text-[#1F1A16] flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-[#9A6F26]" />
                  <span>Disbursed Payouts ({payouts.length})</span>
                </p>
                {payouts.map((pay) => (
                  <div key={pay.id} className="text-[11px] flex justify-between text-[#4A3F35]">
                    <span>
                      {pay.reference} · {new Date(pay.createdAt).toLocaleDateString()}
                    </span>
                    <strong className="tabular-nums text-[#2E6F40]">
                      {formatCurrency(pay.amount, currency, rates)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
