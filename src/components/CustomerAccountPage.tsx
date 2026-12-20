import {
  Download,
  FileDown,
  KeyRound,
  LogOut,
  MailCheck,
  MapPin,
  Package,
  Plus,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Star,
  Store,
  Trash2,
  User,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {
  formatCurrency,
  type CurrencyCode,
  type CustomerAddress,
  type CustomerProfile,
  type OAuthProviderId,
  type Order,
  type ProductReview,
} from '../lib/storeTypes.ts';
import {OAUTH_PROVIDER_META, formatAuthProviderLabel} from '../lib/oauthMeta.ts';
import {validateAntiSpamPhone} from '../lib/validationAndPricing.ts';
import {SellerPortalPanel} from './SellerPortalPanel.tsx';
import {SsoButtonsGrid} from './SsoButtonsGrid.tsx';
import {LoginPanelThemedShell} from './LoginPanelThemedShell.tsx';
import {
  DEFAULT_LOGIN_PANELS_CONFIG,
  type LoginPanelsConfig,
} from '../lib/loginPanelDesigns.ts';

interface CustomerAccountPageProps {
  token: string;
  user: CustomerProfile | null;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  initialPortalMode?: 'customer' | 'seller';
  reviewToken?: string;
  reviewOrderNumber?: string;
  onSelectProduct?: (slug: string) => void;
  onChangePortalMode?: (mode: 'customer' | 'seller') => void;
  multiSellerEnabled?: boolean;
  categories?: string[];
  onAuthSuccess: (token: string, user: CustomerProfile) => void;
  onLogout: () => void;
  loginPanels?: LoginPanelsConfig;
  websiteName?: string;
}

type AuthView =
  | 'login'
  | 'register'
  | 'forgot'
  | 'reset'
  | 'totp_challenge'
  | 'recovery_email'
  | 'recovery_otp'
  | 'recovery_new_totp';

interface OAuthProviderFlags {
  googleEnabled: boolean;
  googleConfigured: boolean;
  microsoftEnabled: boolean;
  microsoftConfigured: boolean;
  enabled?: Partial<Record<OAuthProviderId, boolean>>;
  configured?: Partial<Record<OAuthProviderId, boolean>>;
  authenticatorEnabled: boolean;
}

interface TotpSetupPayload {
  secret: string;
  otpauthUrl: string;
  qrDataUrl: string;
}

export function CustomerAccountPage({
  token,
  user,
  currency,
  rates,
  initialPortalMode = 'customer',
  reviewToken = '',
  reviewOrderNumber = '',
  onSelectProduct,
  onChangePortalMode,
  multiSellerEnabled = false,
  categories = [],
  onAuthSuccess,
  onLogout,
  loginPanels,
  websiteName,
}: CustomerAccountPageProps) {
  const [portalMode, setPortalMode] = useState<'customer' | 'seller'>(initialPortalMode);
  const [accountTab, setAccountTab] = useState<'overview' | 'reviews'>(
    reviewToken ? 'reviews' : 'overview',
  );
  const [view, setView] = useState<AuthView>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [recoveryToken, setRecoveryToken] = useState('');
  const [recoverySetup, setRecoverySetup] = useState<TotpSetupPayload | null>(null);
  const [newTotpVerifyCode, setNewTotpVerifyCode] = useState('');

  const [providers, setProviders] = useState<OAuthProviderFlags | null>(null);
  const [oauthBusy, setOauthBusy] = useState<OAuthProviderId | ''>('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [myReviews, setMyReviews] = useState<ProductReview[]>([]);
  const [activeMagicToken, setActiveMagicToken] = useState(reviewToken);
  const [magicBanner, setMagicBanner] = useState<{
    ok?: string;
    err?: string;
    orderNumber?: string;
  } | null>(null);
  const attemptedMagicRef = useRef<string>('');
  const [revDrafts, setRevDrafts] = useState<
    Record<
      string,
      {rating: number; title: string; comment: string; busy?: boolean; err?: string; ok?: string}
    >
  >({});
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrCountry, setAddrCountry] = useState('India');
  const [addrPin, setAddrPin] = useState('');
  const [addrMsg, setAddrMsg] = useState('');

  // Dashboard 2FA setup state
  const [dashTotpSetup, setDashTotpSetup] = useState<TotpSetupPayload | null>(null);
  const [dashTotpCode, setDashTotpCode] = useState('');
  const [dashSecBusy, setDashSecBusy] = useState(false);
  const [dashSecMsg, setDashSecMsg] = useState('');
  const [dashSecErr, setDashSecErr] = useState('');

  // Buyer RMA / Dispute submission state per order
  const [openRmaOrderNo, setOpenRmaOrderNo] = useState<string>('');
  const [rmaType, setRmaType] = useState<'rma_return' | 'refund' | 'quality_complaint' | 'chargeback'>('rma_return');
  const [rmaVendorId, setRmaVendorId] = useState<string>('');
  const [rmaAmount, setRmaAmount] = useState<string>('');
  const [rmaReason, setRmaReason] = useState<string>('');
  const [rmaBusy, setRmaBusy] = useState(false);
  const [rmaFeedback, setRmaFeedback] = useState<Record<string, {ok?: string; err?: string}>>({});

  const loadProviders = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/oauth/providers');
      if (res.ok) {
        const data = (await res.json()) as OAuthProviderFlags;
        setProviders(data);
      }
    } catch {
      // Ignore network hiccup
    }
  }, []);

  const loadOrders = useCallback(async () => {
    if (!token) return;
    const [meRes, addrRes] = await Promise.all([
      fetch('/api/auth/me', {
        credentials: 'include',
        headers: {Authorization: `Bearer ${token}`},
      }),
      fetch('/api/auth/addresses', {
        credentials: 'include',
        headers: {Authorization: `Bearer ${token}`},
      }),
    ]);
    if (meRes.ok) {
      const data = (await meRes.json()) as {
        user?: CustomerProfile;
        orders?: Order[];
        reviews?: ProductReview[];
      };
      setOrders(data.orders || []);
      setMyReviews(data.reviews || []);
      if (data.user) {
        onAuthSuccess(token, data.user);
      }
    } else if (meRes.status === 403 || meRes.status === 401) {
      onLogout();
    }
    if (addrRes.ok) {
      const ad = (await addrRes.json()) as {addresses?: CustomerAddress[]};
      setSavedAddresses(ad.addresses || []);
    }
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setPortalMode(initialPortalMode);
  }, [initialPortalMode]);

  useEffect(() => {
    void loadProviders();
  }, [loadProviders]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  // 10-Day Post-Delivery Magic Review Auto-Login (30-min / 3-visit / expires after 1st review)
  useEffect(() => {
    const tok = (reviewToken || '').trim();
    if (!tok || attemptedMagicRef.current === tok) return;
    attemptedMagicRef.current = tok;
    setActiveMagicToken(tok);
    setAccountTab('reviews');
    let cancelled = false;

    fetch('/api/auth/review-magic-login', {
      method: 'POST',
      credentials: 'include',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({token: tok}),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          user?: CustomerProfile;
          orderNumber?: string;
          remainingMinutes?: number;
          remainingChances?: number;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.token || !data.user) {
          const msg = data.error || 'This review invitation link has expired.';
          setMagicBanner({err: msg});
          setErrorMsg(msg);
          return;
        }
        setMagicBanner({
          orderNumber: data.orderNumber,
          ok: `Auto-signed in to review Order ${data.orderNumber || reviewOrderNumber || ''}. Window: ${data.remainingMinutes ?? 30} min remaining (${data.remainingChances ?? 2} extra email open(s) left). This link expires automatically after you submit your first review.`,
        });
        setErrorMsg('');
        onAuthSuccess(data.token, data.user);
      })
      .catch(() => {
        if (!cancelled) {
          setMagicBanner({err: 'Could not verify review invitation link. Please sign in manually.'});
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reviewToken, reviewOrderNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  // Listen for Google / Microsoft OAuth popup callback messages
  useEffect(() => {
    function handleOAuthMessage(event: MessageEvent) {
      const origin = event.origin || '';
      const allowedOrigin =
        origin === window.location.origin ||
        origin.endsWith('.run.app') ||
        origin.includes('localhost');
      if (!allowedOrigin || !event.data || typeof event.data !== 'object') return;

      const data = event.data as {
        type?: string;
        role?: string;
        provider?: string;
        token?: string;
        user?: CustomerProfile;
        requiresTotp?: boolean;
        challengeToken?: string;
        email?: string;
        error?: string;
      };

      if (data.type === 'OAUTH_AUTH_ERROR' && (!data.role || data.role === 'customer')) {
        setOauthBusy('');
        setErrorMsg(data.error || 'OAuth sign-in failed.');
        return;
      }

      if (data.type === 'OAUTH_AUTH_SUCCESS' && data.role === 'customer') {
        setOauthBusy('');
        setErrorMsg('');
        if (data.requiresTotp && data.challengeToken) {
          setChallengeToken(data.challengeToken);
          if (data.email) setEmail(data.email);
          setTotpCode('');
          setInfoMsg('Enter the 6-digit code from your Authenticator App to finish signing in.');
          setView('totp_challenge');
          return;
        }
        if (data.token && data.user) {
          void fetch('/api/auth/oauth/sync-cookie', {
            method: 'POST',
            credentials: 'include',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({role: 'customer', token: data.token, rememberMe}),
          }).catch(() => {});
          onAuthSuccess(data.token, data.user);
        }
      }
    }

    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [onAuthSuccess, rememberMe]);

  async function startOAuthPopup(provider: OAuthProviderId) {
    setErrorMsg('');
    setInfoMsg('');
    setOauthBusy(provider);
    const provLabel = OAUTH_PROVIDER_META.find((m) => m.id === provider)?.label || provider;
    try {
      const res = await fetch(`/api/auth/oauth/url?provider=${provider}&role=customer`);
      const data = (await res.json()) as {url?: string; error?: string};
      if (!res.ok || !data.url) {
        setOauthBusy('');
        setErrorMsg(
          data.error || `${provLabel} sign-in is unavailable right now.`,
        );
        return;
      }
      const popup = window.open(
        data.url,
        `advitya_${provider}_oauth`,
        'width=520,height=650,scrollbars=yes,resizable=yes',
      );
      if (!popup) {
        setOauthBusy('');
        setErrorMsg('Popup was blocked by your browser. Please allow popups and try again.');
        return;
      }
      const timer = window.setInterval(() => {
        if (popup.closed) {
          window.clearInterval(timer);
          setOauthBusy((curr) => (curr === provider ? '' : curr));
        }
      }, 600);
    } catch {
      setOauthBusy('');
      setErrorMsg('Could not initiate SSO sign-in.');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      if (view === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          credentials: 'include',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email, password, rememberMe}),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: CustomerProfile;
          requiresTotp?: boolean;
          challengeToken?: string;
          email?: string;
          message?: string;
          error?: string;
        };
        if (res.ok && data.requiresTotp && data.challengeToken) {
          setChallengeToken(data.challengeToken);
          setTotpCode('');
          setInfoMsg(data.message || 'Enter the 6-digit code from your Authenticator App.');
          setView('totp_challenge');
          return;
        }
        if (!res.ok || !data.token || !data.user) {
          setErrorMsg(data.error || 'Login failed.');
          return;
        }
        onAuthSuccess(data.token, data.user);
      } else if (view === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          credentials: 'include',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({name, email, phone, password, rememberMe}),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: CustomerProfile;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          setErrorMsg(data.error || 'Could not create account.');
          return;
        }
        onAuthSuccess(data.token, data.user);
      } else if (view === 'forgot') {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email}),
        });
        const data = (await res.json()) as {message?: string; error?: string};
        if (!res.ok) {
          setErrorMsg(data.error || 'Could not send reset code.');
          return;
        }
        setInfoMsg(
          data.message || 'Check your email inbox for the 6-digit password reset code.',
        );
        setView('reset');
      } else if (view === 'reset') {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email, otp, newPassword}),
        });
        const data = (await res.json()) as {message?: string; error?: string};
        if (!res.ok) {
          setErrorMsg(data.error || 'Invalid or expired reset code.');
          return;
        }
        setInfoMsg(data.message || 'Password updated. Please sign in with your new password.');
        setPassword('');
        setOtp('');
        setNewPassword('');
        setView('login');
      } else if (view === 'totp_challenge') {
        const res = await fetch('/api/auth/totp/verify-login', {
          method: 'POST',
          credentials: 'include',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({challengeToken, code: totpCode.trim(), rememberMe}),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: CustomerProfile;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          setErrorMsg(data.error || 'Invalid 6-digit Authenticator code.');
          return;
        }
        onAuthSuccess(data.token, data.user);
      } else if (view === 'recovery_email') {
        const res = await fetch('/api/auth/totp/recovery/send-otp', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email: email.trim(), role: 'customer'}),
        });
        const data = (await res.json()) as {message?: string; error?: string};
        if (!res.ok) {
          setErrorMsg(data.error || 'Could not send recovery OTP.');
          return;
        }
        setOtp('');
        setInfoMsg(
          data.message || 'Check your email inbox for the 6-digit Authenticator recovery OTP.',
        );
        setView('recovery_otp');
      } else if (view === 'recovery_otp') {
        const res = await fetch('/api/auth/totp/recovery/verify-otp', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email: email.trim(), role: 'customer', otp: otp.trim()}),
        });
        const data = (await res.json()) as {
          recoveryToken?: string;
          setup?: TotpSetupPayload;
          error?: string;
        };
        if (!res.ok || !data.recoveryToken || !data.setup) {
          setErrorMsg(data.error || 'Invalid or expired Email OTP.');
          return;
        }
        setRecoveryToken(data.recoveryToken);
        setRecoverySetup(data.setup);
        setNewTotpVerifyCode('');
        setInfoMsg(
          'Email verified & old lost authenticator removed. Scan this QR code in your new Authenticator App and confirm with its 6-digit code.',
        );
        setView('recovery_new_totp');
      } else if (view === 'recovery_new_totp') {
        await completeRecovery(false);
      }
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function completeRecovery(skipNewSetup: boolean) {
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/totp/recovery/complete', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          recoveryToken,
          code: newTotpVerifyCode.trim(),
          skipNewSetup,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: CustomerProfile;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setErrorMsg(data.error || 'Could not verify new Authenticator App code.');
        return;
      }
      setRecoveryToken('');
      setRecoverySetup(null);
      setNewTotpVerifyCode('');
      setChallengeToken('');
      onAuthSuccess(data.token, data.user);
    } catch {
      setErrorMsg('Network error while registering new authenticator.');
    } finally {
      setLoading(false);
    }
  }

  async function startDashboardTotpSetup() {
    setDashSecErr('');
    setDashSecMsg('');
    setDashSecBusy(true);
    try {
      const res = await fetch('/api/auth/totp/setup', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as TotpSetupPayload & {error?: string};
      if (!res.ok || !data.qrDataUrl) {
        setDashSecErr(data.error || 'Could not start Authenticator setup.');
        return;
      }
      setDashTotpSetup(data);
      setDashTotpCode('');
    } finally {
      setDashSecBusy(false);
    }
  }

  async function confirmDashboardTotpSetup(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setDashSecErr('');
    setDashSecMsg('');
    setDashSecBusy(true);
    try {
      const res = await fetch('/api/auth/totp/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({code: dashTotpCode.trim()}),
      });
      const data = (await res.json()) as {totpEnabled?: boolean; error?: string};
      if (!res.ok || !data.totpEnabled) {
        setDashSecErr(data.error || 'Code did not match.');
        return;
      }
      setDashTotpSetup(null);
      setDashTotpCode('');
      setDashSecMsg('Authenticator App 2FA is now active on your account.');
      onAuthSuccess(token, {...user, totpEnabled: true});
    } finally {
      setDashSecBusy(false);
    }
  }

  async function disableDashboardTotp() {
    if (!user) return;
    setDashSecErr('');
    setDashSecMsg('');
    setDashSecBusy(true);
    try {
      const res = await fetch('/api/auth/totp/disable', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      if (res.ok) {
        setDashTotpSetup(null);
        setDashSecMsg('Authenticator App 2FA has been disabled on your account.');
        onAuthSuccess(token, {...user, totpEnabled: false});
      } else {
        const data = (await res.json().catch(() => ({}))) as {error?: string};
        setDashSecErr(data.error || 'Could not disable Authenticator.');
      }
    } finally {
      setDashSecBusy(false);
    }
  }

  async function handleAddSavedAddress(e: FormEvent) {
    e.preventDefault();
    setAddrMsg('');
    const pCheck = validateAntiSpamPhone(addrPhone, addrCountry);
    if (!pCheck.valid) {
      setAddrMsg(pCheck.error || 'Enter a valid phone number.');
      return;
    }
    const res = await fetch('/api/auth/addresses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        label: addrLabel,
        fullName: addrName,
        phone: pCheck.normalized,
        address: addrStreet,
        city: addrCity,
        state: addrState,
        country: addrCountry,
        pinCode: addrPin,
      }),
    });
    const data = (await res.json()) as {addresses?: CustomerAddress[]; error?: string};
    if (res.ok && data.addresses) {
      setSavedAddresses(data.addresses);
      setAddrName('');
      setAddrPhone('');
      setAddrStreet('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
      setAddrMsg('Address saved to your account.');
    } else {
      setAddrMsg(data.error || 'Could not save address.');
    }
  }

  async function handleDeleteSavedAddress(id: string) {
    const res = await fetch(`/api/auth/addresses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
    });
    if (res.ok) {
      const d = (await res.json()) as {addresses?: CustomerAddress[]};
      setSavedAddresses(d.addresses || []);
    }
  }

  async function handleSubmitOrderRma(e: FormEvent, ord: Order) {
    e.preventDefault();
    setRmaBusy(true);
    setRmaFeedback((prev) => ({...prev, [ord.orderNumber]: {}}));
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(ord.orderNumber)}/disputes`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          customerEmail: ord.email || user?.email || '',
          vendorId: rmaVendorId || undefined,
          type: rmaType,
          reason: rmaReason,
          requestedAmount: Number(rmaAmount || ord.totalAmount),
        }),
      });
      const data = (await res.json()) as {dispute?: {id: string}; error?: string};
      if (!res.ok || !data.dispute) {
        setRmaFeedback((prev) => ({
          ...prev,
          [ord.orderNumber]: {err: data.error || 'Could not submit RMA / dispute ticket.'},
        }));
        return;
      }
      setRmaReason('');
      setOpenRmaOrderNo('');
      setRmaFeedback((prev) => ({
        ...prev,
        [ord.orderNumber]: {
          ok: `RMA / Dispute Ticket ${data.dispute!.id} submitted to seller & marketplace resolution center.`,
        },
      }));
    } catch {
      setRmaFeedback((prev) => ({
        ...prev,
        [ord.orderNumber]: {err: 'Network error submitting RMA ticket.'},
      }));
    } finally {
      setRmaBusy(false);
    }
  }

  const reviewableProducts = useMemo(() => {
    const map = new Map<
      string,
      {
        productId: string;
        productName: string;
        orderNumber: string;
        orderStatus: string;
        orderedAt: string;
      }
    >();
    for (const ord of orders) {
      if (ord.status === 'cancelled' || ord.status === 'failed') continue;
      for (const it of ord.items || []) {
        if (!it.productId || it.isFreeGift) continue;
        if (!map.has(it.productId)) {
          map.set(it.productId, {
            productId: it.productId,
            productName: it.productName,
            orderNumber: ord.orderNumber,
            orderStatus: ord.status,
            orderedAt: ord.createdAt,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [orders]);

  async function handleAccountReviewSubmit(
    e: FormEvent,
    productId: string,
    orderNumber: string,
  ) {
    e.preventDefault();
    const draft = revDrafts[productId] || {rating: 5, title: '', comment: ''};
    if (!draft.comment.trim()) {
      setRevDrafts((prev) => ({
        ...prev,
        [productId]: {...draft, err: 'Please write your review comment before submitting.'},
      }));
      return;
    }
    setRevDrafts((prev) => ({
      ...prev,
      [productId]: {...draft, busy: true, err: '', ok: ''},
    }));
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId,
          orderNumber,
          verificationToken: activeMagicToken || undefined,
          customerName: user?.name,
          customerEmail: user?.email,
          rating: draft.rating || 5,
          title: draft.title.trim(),
          comment: draft.comment.trim(),
        }),
      });
      const data = (await res.json()) as {
        review?: ProductReview;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setRevDrafts((prev) => ({
          ...prev,
          [productId]: {
            ...draft,
            busy: false,
            err: data.error || 'Could not submit review.',
          },
        }));
        if (res.status === 409) {
          void loadOrders();
        }
        return;
      }
      if (data.review) {
        setMyReviews((prev) => [data.review!, ...prev.filter((r) => r.productId !== productId)]);
      }
      if (activeMagicToken) {
        setActiveMagicToken('');
        setMagicBanner({
          ok: 'Review submitted! Your 1-time email auto-login link has now expired for security.',
        });
      }
      setRevDrafts((prev) => ({
        ...prev,
        [productId]: {
          rating: 5,
          title: '',
          comment: '',
          busy: false,
          ok: data.message || 'Your review has been submitted.',
        },
      }));
    } catch {
      setRevDrafts((prev) => ({
        ...prev,
        [productId]: {...draft, busy: false, err: 'Network error submitting review.'},
      }));
    }
  }

  const portalSwitcher = multiSellerEnabled ? (
    <div className="max-w-md mx-auto mb-6 flex border border-[#E4D9C8] rounded-lg p-1 bg-white">
      <button
        type="button"
        onClick={() => {
          setPortalMode('customer');
          onChangePortalMode?.('customer');
        }}
        className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer ${
          portalMode === 'customer' ? 'bg-[#7A241D] text-white' : 'text-[#6B5E52] hover:text-[#1F1A16]'
        }`}
      >
        <User className="w-3.5 h-3.5" />
        <span>Devotee Account</span>
      </button>
      <button
        type="button"
        onClick={() => {
          setPortalMode('seller');
          onChangePortalMode?.('seller');
        }}
        className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer ${
          portalMode === 'seller' ? 'bg-[#7A241D] text-white' : 'text-[#6B5E52] hover:text-[#1F1A16]'
        }`}
      >
        <Store className="w-3.5 h-3.5" />
        <span>Seller / Vendor Portal</span>
      </button>
    </div>
  ) : null;

  if (multiSellerEnabled && portalMode === 'seller') {
    return (
      <main className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-10">
        {portalSwitcher}
        <SellerPortalPanel
          currency={currency}
          rates={rates}
          categories={categories}
          vendorLoginTheme={loginPanels?.vendor || DEFAULT_LOGIN_PANELS_CONFIG.vendor}
          websiteName={websiteName}
        />
      </main>
    );
  }

  if (token && user) {
    const providerLabel = formatAuthProviderLabel(user.authProvider);

    return (
      <main className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-10 space-y-8">
        {portalSwitcher}
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#F3ECE1] border border-[#E4D9C8] flex items-center justify-center text-[#7A241D]">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">{user.name}</h1>
              <p className="text-xs text-[#6B5E52]">
                {user.email} {user.phone ? `· ${user.phone}` : ''} · Signed in via {providerLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1F1A16] border border-[#CDBEAA] hover:border-[#7A241D] rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Account Section Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E4D9C8] pb-3">
          <button
            type="button"
            onClick={() => setAccountTab('overview')}
            className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              accountTab === 'overview'
                ? 'bg-[#7A241D] text-white'
                : 'bg-white text-[#4A3F35] border border-[#E4D9C8] hover:border-[#9A6F26]'
            }`}
          >
            Orders, Addresses &amp; Security ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setAccountTab('reviews')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              accountTab === 'reviews'
                ? 'bg-[#7A241D] text-white'
                : 'bg-white text-[#4A3F35] border border-[#E4D9C8] hover:border-[#9A6F26]'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>Product Reviews ({reviewableProducts.length})</span>
          </button>
        </div>

        {magicBanner?.ok && (
          <div className="p-4 rounded-xl bg-[#2E6F40]/10 border border-[#2E6F40]/30 text-xs text-[#2E6F40] font-medium">
            {magicBanner.ok}
          </div>
        )}
        {magicBanner?.err && (
          <div className="p-4 rounded-xl bg-[#7A241D]/10 border border-[#7A241D]/30 text-xs text-[#7A241D] font-medium">
            {magicBanner.err}
          </div>
        )}

        {accountTab === 'reviews' ? (
          <section className="bg-white border border-[#E4D9C8] rounded-xl p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                Write Verified Product Reviews
              </h2>
              <p className="text-xs text-[#6B5E52] mt-1">
                Submit one verified review per purchased item. Once a review is submitted for a
                product, it is locked and cannot be edited or resubmitted.
              </p>
            </div>

            {reviewableProducts.length === 0 ? (
              <div className="p-6 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] text-sm text-[#6B5E52]">
                No eligible purchased products found on your account yet. Place an order with{' '}
                <strong>{user.email}</strong> to unlock verified buyer reviews.
              </div>
            ) : (
              <div className="space-y-4">
                {reviewableProducts.map((item) => {
                  const existing = myReviews.find((r) => r.productId === item.productId);
                  const draft = revDrafts[item.productId] || {
                    rating: 5,
                    title: '',
                    comment: '',
                  };
                  return (
                    <div
                      key={item.productId}
                      className="p-5 rounded-xl border border-[#E4D9C8] bg-[#FAF7F2] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-display text-lg font-semibold text-[#1F1A16]">
                            {item.productName}
                          </p>
                          <p className="text-[11px] text-[#6B5E52]">
                            Order {item.orderNumber} · Status:{' '}
                            <span className="capitalize font-semibold">{item.orderStatus}</span>
                          </p>
                        </div>
                        {onSelectProduct && (
                          <button
                            type="button"
                            onClick={() => onSelectProduct(item.productId)}
                            className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
                          >
                            View Product
                          </button>
                        )}
                      </div>

                      {existing ? (
                        <div className="p-4 rounded-lg bg-white border border-[#2E6F40]/30 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#7A241D]">
                              <ShieldCheck className="w-4 h-4 text-[#2E6F40]" />
                              Your review is already submitted.
                            </span>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#F3ECE1] text-[#4A3F35] capitalize">
                              {existing.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex text-[#F59E0B]">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3.5 h-3.5 ${
                                    s <= existing.rating ? 'fill-current' : 'opacity-25'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-xs font-bold text-[#1F1A16]">
                              {existing.title}
                            </span>
                          </div>
                          <p className="text-xs text-[#4A3F35] leading-relaxed">
                            {existing.comment}
                          </p>
                        </div>
                      ) : (
                        <form
                          onSubmit={(e) =>
                            void handleAccountReviewSubmit(e, item.productId, item.orderNumber)
                          }
                          className="p-4 rounded-lg bg-white border border-[#E4D9C8] space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                                Star Rating *
                              </label>
                              <select
                                value={draft.rating}
                                onChange={(e) =>
                                  setRevDrafts((prev) => ({
                                    ...prev,
                                    [item.productId]: {
                                      ...draft,
                                      rating: Number(e.target.value),
                                    },
                                  }))
                                }
                                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                              >
                                <option value={5}>5 Stars — Excellent</option>
                                <option value={4}>4 Stars — Very Good</option>
                                <option value={3}>3 Stars — Good</option>
                                <option value={2}>2 Stars — Fair</option>
                                <option value={1}>1 Star — Needs Improvement</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                                Review Headline
                              </label>
                              <input
                                type="text"
                                value={draft.title}
                                onChange={(e) =>
                                  setRevDrafts((prev) => ({
                                    ...prev,
                                    [item.productId]: {...draft, title: e.target.value},
                                  }))
                                }
                                placeholder="Genuine quality & great packaging"
                                className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                              Your Review *
                            </label>
                            <textarea
                              required
                              rows={3}
                              value={draft.comment}
                              onChange={(e) =>
                                setRevDrafts((prev) => ({
                                  ...prev,
                                  [item.productId]: {...draft, comment: e.target.value},
                                }))
                              }
                              placeholder="Share your honest experience with this product..."
                              className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                            />
                          </div>
                          {draft.err && (
                            <p className="text-xs text-[#7A241D] bg-[#7A241D]/10 px-3 py-2 rounded font-medium">
                              {draft.err}
                            </p>
                          )}
                          {draft.ok && (
                            <p className="text-xs text-[#2E6F40] bg-[#2E6F40]/10 px-3 py-2 rounded font-medium">
                              {draft.ok}
                            </p>
                          )}
                          <button
                            type="submit"
                            disabled={Boolean(draft.busy)}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer disabled:opacity-60"
                          >
                            {draft.busy ? 'Submitting...' : 'Submit Verified Review'}
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          <>

        {/* Authenticator App (2FA) Security Card */}
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#F3ECE1] border border-[#E4D9C8] flex items-center justify-center text-[#7A241D]">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                  Authenticator App Security (2FA)
                </h2>
                <p className="text-xs text-[#6B5E52]">
                  {user.totpEnabled
                    ? 'Active — 6-digit Authenticator App code required at sign-in.'
                    : 'Optional extra protection with Google Authenticator, Microsoft Authenticator, or Authy.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {user.totpEnabled ? (
                <button
                  type="button"
                  disabled={dashSecBusy}
                  onClick={disableDashboardTotp}
                  className="px-4 py-2 text-xs font-semibold text-[#7A241D] border border-[#CDBEAA] hover:border-[#7A241D] rounded-md cursor-pointer"
                >
                  Disable Authenticator
                </button>
              ) : (
                providers?.authenticatorEnabled !== false &&
                !dashTotpSetup && (
                  <button
                    type="button"
                    disabled={dashSecBusy}
                    onClick={startDashboardTotpSetup}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded-md cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{dashSecBusy ? 'Generating QR...' : 'Link Authenticator App'}</span>
                  </button>
                )
              )}
            </div>
          </div>

          {dashSecMsg && (
            <p className="text-xs text-[#2E6F40] bg-[#2E6F40]/10 px-3 py-2 rounded font-medium">
              {dashSecMsg}
            </p>
          )}
          {dashSecErr && (
            <p className="text-xs text-[#7A241D] bg-[#7A241D]/10 px-3 py-2 rounded font-medium">
              {dashSecErr}
            </p>
          )}

          {dashTotpSetup && (
            <div className="p-4 sm:p-5 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-4 flex flex-col items-center">
                <img
                  src={dashTotpSetup.qrDataUrl}
                  alt="Scan Authenticator QR Code"
                  className="w-40 h-40 rounded-lg border border-[#E4D9C8] bg-white p-2"
                />
              </div>
              <form onSubmit={confirmDashboardTotpSetup} className="md:col-span-8 space-y-3">
                <p className="text-xs text-[#4A3F35] leading-relaxed">
                  1. Scan this QR code in Google Authenticator, Microsoft Authenticator, or Authy.
                  <br />
                  2. Or enter manual key:{' '}
                  <code className="px-1.5 py-0.5 bg-white border border-[#E4D9C8] rounded font-mono-tabular font-semibold text-[#1F1A16]">
                    {dashTotpSetup.secret}
                  </code>
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    required
                    type="text"
                    maxLength={6}
                    value={dashTotpCode}
                    onChange={(e) => setDashTotpCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-44 px-3 py-2 text-sm font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                  />
                  <button
                    type="submit"
                    disabled={dashSecBusy}
                    className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
                  >
                    Verify &amp; Activate
                  </button>
                  <button
                    type="button"
                    onClick={() => setDashTotpSetup(null)}
                    className="px-3 py-2 text-xs text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Saved Addresses Manager */}
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#9A6F26]" />
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              Saved Delivery Addresses ({savedAddresses.length})
            </h2>
          </div>

          {savedAddresses.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-3.5 rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#1F1A16]">
                      {addr.label} · {addr.fullName}
                    </p>
                    <p className="text-[#4A3F35] mt-0.5">{addr.address}</p>
                    <p className="text-[#6B5E52]">
                      {addr.city}, {addr.state} {addr.pinCode} ({addr.country})
                    </p>
                    <p className="font-mono-tabular text-[#6B5E52] mt-0.5">{addr.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteSavedAddress(addr.id)}
                    aria-label="Delete saved address"
                    className="text-[#8C7E70] hover:text-[#7A241D] p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddSavedAddress} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#F3ECE1]">
            <input
              required
              type="text"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="Label (Home / Office)"
              className="px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <input
              required
              type="text"
              value={addrName}
              onChange={(e) => setAddrName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <input
              required
              type="tel"
              value={addrPhone}
              onChange={(e) => setAddrPhone(e.target.value)}
              placeholder="10-digit Mobile"
              className="px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <input
              required
              type="text"
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              placeholder="Street Address"
              className="px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <input
              required
              type="text"
              value={addrCity}
              onChange={(e) => setAddrCity(e.target.value)}
              placeholder="City"
              className="px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <input
              type="text"
              value={addrState}
              onChange={(e) => setAddrState(e.target.value)}
              placeholder="State"
              className="px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <input
              required
              type="text"
              value={addrPin}
              onChange={(e) => setAddrPin(e.target.value)}
              placeholder="PIN / Postal"
              className="px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Address</span>
            </button>
          </form>
          {addrMsg && <p className="text-xs text-[#7A241D] font-medium">{addrMsg}</p>}
        </div>

        <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4D9C8] bg-[#FAF7F2] flex items-center gap-2">
            <Package className="w-4 h-4 text-[#9A6F26]" />
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              Your Orders &amp; Invoices ({orders.length})
            </h2>
          </div>

          {orders.length === 0 ? (
            <div className="p-8 text-sm text-[#6B5E52]">
              No orders linked to {user.email} yet.
            </div>
          ) : (
            <div className="divide-y divide-[#F3ECE1]">
              {orders.map((ord) => (
                <div key={ord.id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-mono-tabular text-sm font-bold text-[#1F1A16]">
                        {ord.orderNumber}
                      </p>
                      <p className="text-xs text-[#6B5E52] mt-0.5">
                        {ord.items.length} item(s) · {ord.paymentGatewayName} ·{' '}
                        <span className="capitalize font-medium text-[#7A241D]">{ord.status}</span>
                      </p>
                      {ord.shipment && (
                        <p className="text-xs text-[#2E6F40] mt-1 font-medium">
                          {ord.shipment.courierName} · AWB: {ord.shipment.awbCode}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <a
                        href={`/api/orders/${encodeURIComponent(ord.orderNumber)}/invoice.pdf?contact=${encodeURIComponent(ord.email || ord.phone)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#F3ECE1] hover:bg-[#EAE0CF] text-[#1F1A16] border border-[#CDBEAA] rounded"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>Invoice PDF</span>
                      </a>
                      <p className="font-bold text-base tabular-nums text-[#1F1A16]">
                        {formatCurrency(ord.totalAmount, currency, rates)}
                      </p>
                    </div>
                  </div>

                  {ord.downloadGrants && ord.downloadGrants.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F3ECE1]">
                      {ord.downloadGrants.map((grant) => (
                        <a
                          key={grant.id}
                          href={`/api/downloads/${encodeURIComponent(grant.token)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded bg-[#FFF8EC] border border-[#DFC48C] text-[#7A241D]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>
                            {grant.productName} ({grant.downloadsUsed}/{grant.downloadLimit || '∞'})
                          </span>
                        </a>
                      ))}
                    </div>
                  )}

                  {ord.notes && ord.notes.filter((n) => n.visibility === 'customer').length > 0 && (
                    <div className="p-2.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-xs text-[#4A3F35]">
                      {ord.notes
                        .filter((n) => n.visibility === 'customer')
                        .map((n) => (
                          <p key={n.id}>Note: {n.message}</p>
                        ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-[#F3ECE1] flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (openRmaOrderNo === ord.orderNumber) {
                          setOpenRmaOrderNo('');
                        } else {
                          setOpenRmaOrderNo(ord.orderNumber);
                          setRmaVendorId(ord.vendorSplits?.[0]?.vendorId || '');
                          setRmaAmount(String(ord.totalAmount));
                          setRmaReason('');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>
                        {openRmaOrderNo === ord.orderNumber
                          ? 'Cancel Return / Dispute'
                          : 'Request Return / Dispute (RMA)'}
                      </span>
                    </button>
                    {rmaFeedback[ord.orderNumber]?.ok && (
                      <span className="text-xs font-medium text-[#2E6F40]">
                        {rmaFeedback[ord.orderNumber].ok}
                      </span>
                    )}
                  </div>

                  {openRmaOrderNo === ord.orderNumber && (
                    <form
                      onSubmit={(e) => void handleSubmitOrderRma(e, ord)}
                      className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                            Ticket Type
                          </label>
                          <select
                            value={rmaType}
                            onChange={(e) =>
                              setRmaType(
                                e.target.value as
                                  | 'rma_return'
                                  | 'refund'
                                  | 'quality_complaint'
                                  | 'chargeback',
                              )
                            }
                            className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                          >
                            <option value="rma_return">RMA Return Request</option>
                            <option value="refund">Full / Partial Refund</option>
                            <option value="quality_complaint">Damaged / Not As Described</option>
                            <option value="chargeback">Payment / Chargeback Dispute</option>
                          </select>
                        </div>
                        {ord.vendorSplits && ord.vendorSplits.length > 0 && (
                          <div>
                            <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                              Seller Store
                            </label>
                            <select
                              value={rmaVendorId}
                              onChange={(e) => setRmaVendorId(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
                            >
                              {ord.vendorSplits.map((sp) => (
                                <option key={sp.vendorId} value={sp.vendorId}>
                                  {sp.vendorName} (₹{sp.grossAmount})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        <div>
                          <label className="block text-[11px] font-semibold text-[#4A3F35] mb-1">
                            Requested Refund (INR)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={ord.totalAmount}
                            value={rmaAmount}
                            onChange={(e) => setRmaAmount(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-white"
                          />
                        </div>
                      </div>
                      <textarea
                        required
                        minLength={6}
                        rows={2}
                        value={rmaReason}
                        onChange={(e) => setRmaReason(e.target.value)}
                        placeholder="Describe issue (damage, missing item, or return details)..."
                        className="w-full px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-white"
                      />
                      {rmaFeedback[ord.orderNumber]?.err && (
                        <p className="text-xs text-[#7A241D] font-medium">
                          {rmaFeedback[ord.orderNumber].err}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={rmaBusy}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
                      >
                        {rmaBusy ? 'Submitting Ticket...' : 'Submit RMA / Dispute Ticket'}
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
          </>
        )}
      </main>
    );
  }

  const customerEnabledSsoMap: Partial<Record<OAuthProviderId, boolean>> = providers?.enabled || {
    google: Boolean(providers?.googleEnabled),
    microsoft: Boolean(providers?.microsoftEnabled),
  };
  const showSsoButtons =
    (view === 'login' || view === 'register') &&
    providers &&
    OAUTH_PROVIDER_META.some((p) => customerEnabledSsoMap[p.id] === true);

  const activeCustomerLoginTheme =
    loginPanels?.customer || DEFAULT_LOGIN_PANELS_CONFIG.customer;

  return (
    <LoginPanelThemedShell
      config={activeCustomerLoginTheme}
      websiteName={websiteName || 'Petals Crystal Store'}
      topBar={portalSwitcher}
    >
      <div className="w-full">
        <div className="w-11 h-11 rounded-lg bg-[#F3ECE1] border border-[#E4D9C8] flex items-center justify-center text-[#7A241D] mb-4">
          {view === 'totp_challenge' ? (
            <ShieldCheck className="w-5 h-5" />
          ) : view.startsWith('recovery_') ? (
            <MailCheck className="w-5 h-5" />
          ) : (
            <KeyRound className="w-5 h-5" />
          )}
        </div>

        <h1 className="font-display text-3xl font-semibold text-[#1F1A16] mb-1">
          {view === 'login' && 'Devotee Sign In'}
          {view === 'register' && 'Create Your Account'}
          {view === 'forgot' && 'Forgot Password'}
          {view === 'reset' && 'Reset Password'}
          {view === 'totp_challenge' && 'Authenticator Verification'}
          {view === 'recovery_email' && 'Lost Mobile Recovery'}
          {view === 'recovery_otp' && 'Verify Email OTP'}
          {view === 'recovery_new_totp' && 'Register New Authenticator'}
        </h1>
        <p className="text-xs text-[#6B5E52] mb-5 leading-relaxed">
          {view === 'login' &&
            'Sign in with Email ID & Password, or continue with any enabled social SSO account.'}
          {view === 'register' && 'Register with your Email ID or social sign-in for faster checkout.'}
          {view === 'forgot' && 'Enter your registered Email ID to receive a 6-digit reset code.'}
          {view === 'reset' && 'Enter the 6-digit code sent to your email and choose a new password.'}
          {view === 'totp_challenge' &&
            'Open your Authenticator App and enter the current 6-digit code.'}
          {view === 'recovery_email' &&
            'Mobile lost or Authenticator app unavailable? Verify your Email ID via online OTP to clear the lost authenticator and set up a new phone.'}
          {view === 'recovery_otp' &&
            'Enter the 6-digit Email OTP dispatched to your registered Email ID.'}
          {view === 'recovery_new_totp' &&
            'Scan the QR code below with your new mobile Authenticator App and confirm with its 6-digit code.'}
        </p>

        {/* All Enabled SSO Buttons */}
        {showSsoButtons && (
          <SsoButtonsGrid
            enabledMap={customerEnabledSsoMap}
            busyProvider={oauthBusy}
            onSelectProvider={(prov) => void startOAuthPopup(prov)}
            actionPrefix="Continue with"
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {view === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                  Full Name *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
            </>
          )}

          {(view === 'login' ||
            view === 'register' ||
            view === 'forgot' ||
            view === 'reset' ||
            view === 'recovery_email' ||
            view === 'recovery_otp') && (
            <div>
              <label className="block text-xs font-semibold text-[#4A3F35] mb-1">Email ID *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="devotee@example.com"
                className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
              />
            </div>
          )}

          {(view === 'login' || view === 'register') && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                  Password *
                </label>
                <input
                  required
                  type="password"
                  minLength={view === 'register' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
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
                  <strong>Remember me for 1 month</strong> (otherwise browser session cookie stays signed in for 1 week)
                </span>
              </label>
            </>
          )}

          {view === 'reset' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                  6-Digit Reset Code *
                </label>
                <input
                  required
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                  New Password (6+ chars) *
                </label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Choose new password"
                  className="w-full px-3 py-2 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
            </>
          )}

          {view === 'totp_challenge' && (
            <div>
              <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                6-Digit Authenticator Code *
              </label>
              <input
                required
                autoFocus
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="000000"
                className="w-full px-3 py-2.5 text-center text-lg tracking-[0.25em] font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
              />
            </div>
          )}

          {view === 'recovery_otp' && (
            <div>
              <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                6-Digit Online Email OTP *
              </label>
              <input
                required
                autoFocus
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="w-full px-3 py-2.5 text-center text-lg tracking-[0.25em] font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
              />
            </div>
          )}

          {view === 'recovery_new_totp' && recoverySetup && (
            <div className="space-y-4">
              <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg flex flex-col items-center text-center space-y-2.5">
                <img
                  src={recoverySetup.qrDataUrl}
                  alt="New Authenticator QR Code"
                  className="w-44 h-44 rounded-lg border border-[#E4D9C8] bg-white p-2"
                />
                <p className="text-[11px] text-[#6B5E52]">
                  Manual setup key:{' '}
                  <code className="px-1.5 py-0.5 bg-white border border-[#E4D9C8] rounded font-mono-tabular font-semibold text-[#1F1A16]">
                    {recoverySetup.secret}
                  </code>
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A3F35] mb-1">
                  Enter 6-Digit Code from New Authenticator *
                </label>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={newTotpVerifyCode}
                  onChange={(e) => setNewTotpVerifyCode(e.target.value)}
                  placeholder="000000"
                  className="w-full px-3 py-2.5 text-center text-lg tracking-[0.25em] font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
                />
              </div>
            </div>
          )}

          {infoMsg && (
            <p className="text-xs text-[#2E6F40] bg-[#2E6F40]/10 px-3 py-2 rounded font-medium">
              {infoMsg}
            </p>
          )}
          {errorMsg && (
            <p className="text-xs text-[#7A241D] bg-[#7A241D]/10 px-3 py-2 rounded font-medium">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md transition-colors cursor-pointer"
          >
            {loading
              ? 'Please wait...'
              : view === 'login'
                ? 'Sign In'
                : view === 'register'
                  ? 'Create Account'
                  : view === 'forgot'
                    ? 'Send Reset Code'
                    : view === 'reset'
                      ? 'Update Password'
                      : view === 'totp_challenge'
                        ? 'Verify & Sign In'
                        : view === 'recovery_email'
                          ? 'Send Email Recovery OTP'
                          : view === 'recovery_otp'
                            ? 'Verify OTP & Generate New QR'
                            : 'Activate New Authenticator & Sign In'}
          </button>

          {view === 'recovery_new_totp' && (
            <button
              type="button"
              disabled={loading}
              onClick={() => void completeRecovery(true)}
              className="w-full py-2 text-xs font-semibold text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
            >
              Sign in without linking a new Authenticator right now
            </button>
          )}
        </form>

        <div className="mt-5 pt-4 border-t border-[#F3ECE1] flex flex-wrap items-center justify-between gap-2 text-xs">
          {view === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setInfoMsg('');
                  setView('register');
                }}
                className="text-[#7A241D] font-semibold hover:underline cursor-pointer"
              >
                Create an account
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setInfoMsg('');
                  setView('forgot');
                }}
                className="text-[#6B5E52] hover:text-[#1F1A16] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setInfoMsg('');
                  setView('recovery_email');
                }}
                className="w-full text-left pt-1 text-[11px] text-[#6B5E52] hover:text-[#7A241D] flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-[#9A6F26]" />
                <span>Lost mobile / Authenticator app unavailable? Verify via Email OTP</span>
              </button>
            </>
          ) : view === 'totp_challenge' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setInfoMsg('');
                  setView('recovery_email');
                }}
                className="text-[#7A241D] font-semibold hover:underline cursor-pointer"
              >
                Lost mobile / Authenticator unavailable? Verify via Email OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setInfoMsg('');
                  setView('login');
                }}
                className="text-[#6B5E52] hover:text-[#1F1A16] hover:underline cursor-pointer"
              >
                Back
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setInfoMsg('');
                setView('login');
              }}
              className="text-[#7A241D] font-semibold hover:underline cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </LoginPanelThemedShell>
  );
}
