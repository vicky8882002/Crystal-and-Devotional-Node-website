import {
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  Power,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState, type FormEvent} from 'react';
import type {StoreSettings} from '../../lib/storeTypes.ts';
import {
  ALL_SMS_TRIGGER_META,
  ALL_SMS_TRIGGERS,
  DEFAULT_SMS_CONFIG,
  DEFAULT_SMS_TEMPLATES,
  SMS_PROVIDER_PRESETS,
  getSmsProviderPreset,
  renderSmsTemplate,
  sanitizeSmsConfig,
  type SmsConfig,
  type SmsDispatchLog,
  type SmsProviderGroup,
  type SmsTriggerKey,
} from '../../lib/smsProviders.ts';

interface SmsManagerTabProps {
  token: string;
  settings: StoreSettings;
  setSettings: React.Dispatch<React.SetStateAction<StoreSettings | null>>;
  saving: boolean;
  onSaveSettings: (nextSettings: StoreSettings) => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

const PROVIDER_GROUPS: SmsProviderGroup[] = [
  'India DLT & Transactional Gateways',
  'Global Cloud SMS APIs',
  'Custom HTTP / Webhook Gateway',
];

const SHORTCODE_CHIPS = [
  '{{storeName}}',
  '{{orderNumber}}',
  '{{customerName}}',
  '{{totalAmount}}',
  '{{statusLabel}}',
  '{{courierName}}',
  '{{awbCode}}',
  '{{trackingUrl}}',
  '{{refundAmount}}',
  '{{upiTxnId}}',
  '{{reviewUrl}}',
  '{{otpCode}}',
  '{{customNote}}',
];

function computeSmsSegments(text: string): {chars: number; segments: number; unicode: boolean} {
  const chars = text.length;
  const unicode = /[^\x20-\x7E\n\r]/.test(text);
  const perSeg = unicode ? 70 : 160;
  const multiSeg = unicode ? 67 : 153;
  if (chars <= perSeg) return {chars, segments: chars === 0 ? 0 : 1, unicode};
  return {chars, segments: Math.ceil(chars / multiSeg), unicode};
}

export function SmsManagerTab({
  token,
  settings,
  setSettings,
  saving,
  onSaveSettings,
  onFeedback,
  onError,
}: SmsManagerTabProps) {
  const sms: SmsConfig = useMemo(
    () => sanitizeSmsConfig(settings.sms || DEFAULT_SMS_CONFIG),
    [settings.sms],
  );
  const activePreset = useMemo(() => getSmsProviderPreset(sms.providerId), [sms.providerId]);

  const [smsLogs, setSmsLogs] = useState<SmsDispatchLog[]>([]);
  const [envStatus, setEnvStatus] = useState<Record<string, boolean>>({});
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [expandedTrigger, setExpandedTrigger] = useState<SmsTriggerKey>('order_confirmation');
  const [logFilter, setLogFilter] = useState<'all' | SmsDispatchLog['status']>('all');

  const [testPhone, setTestPhone] = useState('');
  const [testTrigger, setTestTrigger] = useState<SmsTriggerKey>('order_confirmation');
  const [testMessageOverride, setTestMessageOverride] = useState('');
  const [sendingTest, setSendingTest] = useState(false);

  const [broadcastPhones, setBroadcastPhones] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  const updateSms = useCallback(
    (patch: Partial<SmsConfig>) => {
      setSettings((prev) => {
        if (!prev) return prev;
        const current = sanitizeSmsConfig(prev.sms || DEFAULT_SMS_CONFIG);
        return {
          ...prev,
          sms: {
            ...current,
            ...patch,
          },
        };
      });
    },
    [setSettings],
  );

  const updateTriggerEnabled = useCallback(
    (key: SmsTriggerKey, enabled: boolean) => {
      setSettings((prev) => {
        if (!prev) return prev;
        const current = sanitizeSmsConfig(prev.sms || DEFAULT_SMS_CONFIG);
        return {
          ...prev,
          sms: {
            ...current,
            triggers: {
              ...current.triggers,
              [key]: enabled,
            },
          },
        };
      });
    },
    [setSettings],
  );

  const updateTriggerTemplate = useCallback(
    (key: SmsTriggerKey, patch: {body?: string; dltTemplateId?: string}) => {
      setSettings((prev) => {
        if (!prev) return prev;
        const current = sanitizeSmsConfig(prev.sms || DEFAULT_SMS_CONFIG);
        return {
          ...prev,
          sms: {
            ...current,
            templates: {
              ...current.templates,
              [key]: {
                ...current.templates[key],
                ...patch,
              },
            },
          },
        };
      });
    },
    [setSettings],
  );

  const setAllTriggers = useCallback(
    (enabled: boolean) => {
      setSettings((prev) => {
        if (!prev) return prev;
        const current = sanitizeSmsConfig(prev.sms || DEFAULT_SMS_CONFIG);
        const triggers = {...current.triggers};
        for (const k of ALL_SMS_TRIGGERS) {
          triggers[k] = enabled;
        }
        return {
          ...prev,
          sms: {
            ...current,
            enabled: enabled ? true : current.enabled,
            triggers,
          },
        };
      });
    },
    [setSettings],
  );

  const fetchSmsStatus = useCallback(async () => {
    if (!token) return;
    setLoadingLogs(true);
    try {
      const res = await fetch('/api/admin/sms', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (res.ok) {
        const data = (await res.json()) as {
          smsLogs?: SmsDispatchLog[];
          smsEnvStatus?: Record<string, boolean>;
        };
        setSmsLogs(Array.isArray(data.smsLogs) ? data.smsLogs : []);
        if (data.smsEnvStatus) setEnvStatus(data.smsEnvStatus);
      }
    } finally {
      setLoadingLogs(false);
    }
  }, [token]);

  useEffect(() => {
    void fetchSmsStatus();
  }, [fetchSmsStatus]);

  const handleCopyEnvKey = (key: string) => {
    void navigator.clipboard?.writeText(key);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(''), 1500);
  };

  const handleSendTest = async (e: FormEvent) => {
    e.preventDefault();
    if (!testPhone.trim()) {
      onError('Enter a recipient phone number for the test SMS.');
      return;
    }
    setSendingTest(true);
    onError('');
    try {
      const res = await fetch('/api/admin/sms/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: testPhone.trim(),
          triggerKey: testTrigger,
          message: testMessageOverride.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {log?: SmsDispatchLog; error?: string};
      if (!res.ok) {
        onError(data.error || 'Could not send test SMS.');
        return;
      }
      onFeedback(
        `Test SMS processed (${data.log?.status || 'ok'}): ${data.log?.detail || ''}`,
      );
      await fetchSmsStatus();
    } finally {
      setSendingTest(false);
    }
  };

  const handleSendBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    if (!broadcastPhones.trim() || !broadcastMessage.trim()) {
      onError('Enter phone numbers and an SMS message.');
      return;
    }
    setSendingBroadcast(true);
    onError('');
    try {
      const res = await fetch('/api/admin/sms/send-custom', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          recipients: broadcastPhones,
          message: broadcastMessage.trim(),
        }),
      });
      const data = (await res.json()) as {sentCount?: number; error?: string};
      if (!res.ok) {
        onError(data.error || 'Could not send custom SMS.');
        return;
      }
      onFeedback(`Custom SMS dispatched to ${data.sentCount || 0} recipient(s).`);
      setBroadcastMessage('');
      await fetchSmsStatus();
    } finally {
      setSendingBroadcast(false);
    }
  };

  const activeSecretReady = Boolean(envStatus[sms.providerId]);
  const enabledTriggerCount = ALL_SMS_TRIGGERS.filter((k) => sms.triggers[k]).length;

  const filteredLogs = useMemo(
    () => (logFilter === 'all' ? smsLogs : smsLogs.filter((l) => l.status === logFilter)),
    [logFilter, smsLogs],
  );

  const sampleVars = useMemo(
    () => ({
      storeName: settings.websiteName || 'Advitya Sanatani Store',
      orderNumber: 'ADV-1042',
      customerName: 'Aarav',
      totalAmount: '1899',
      statusLabel: 'Shipped',
      courierName: 'BlueDart',
      awbCode: 'BD987654321',
      trackingUrl: `${(settings.siteUrl || 'https://yourstore.com').replace(/\/+$/, '')}/track-order`,
      refundAmount: '499',
      upiTxnId: '412345678901',
      reviewUrl: `${(settings.siteUrl || 'https://yourstore.com').replace(/\/+$/, '')}/review`,
      otpCode: '482910',
      customNote: 'Your order is ready for dispatch.',
    }),
    [settings.siteUrl, settings.websiteName],
  );

  const broadcastStats = computeSmsSegments(broadcastMessage);

  return (
    <div className="space-y-6">
      {/* Top Header + Master ALL SMS Switch */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-[#7A241D]" />
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A16]">
              SMS Providers &amp; Order SMS
            </h1>
            <span
              className={`px-2.5 py-0.5 text-[11px] font-semibold rounded border ${
                sms.enabled
                  ? 'bg-[#EDF7EE] border-[#B6E0BA] text-[#1D5E2A]'
                  : 'bg-[#F8F1EA] border-[#E4D9C8] text-[#6B5E52]'
              }`}
            >
              {sms.enabled ? 'Master SMS: ON' : 'Master SMS: OFF'}
            </span>
            <span
              className={`px-2.5 py-0.5 text-[11px] font-semibold rounded border ${
                activeSecretReady
                  ? 'bg-[#EDF7EE] border-[#B6E0BA] text-[#1D5E2A]'
                  : 'bg-[#FFF8EB] border-[#F0D5A0] text-[#8A5B0E]'
              }`}
            >
              {activeSecretReady
                ? `${activePreset.name}: Connected`
                : `${activePreset.name}: Preview Mode`}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#6B5E52]">
            Connect any India DLT or global SMS gateway to send order updates, UPI alerts, OTPs,
            and custom SMS messages. {enabledTriggerCount}/{ALL_SMS_TRIGGERS.length} individual SMS
            events are currently enabled.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => updateSms({enabled: !sms.enabled})}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
              sms.enabled
                ? 'bg-[#1D5E2A] text-white border-[#1D5E2A] hover:bg-[#174A21]'
                : 'bg-white text-[#1F1A16] border-[#CDBEAA] hover:bg-[#FAF7F2]'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{sms.enabled ? 'Turn OFF All SMS' : 'Turn ON All SMS'}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSaveSettings(settings)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621C16] rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save SMS Settings'}</span>
          </button>
        </div>
      </div>

      {/* Provider Selector & Gateway Credentials Info */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              1. Choose SMS Service Provider ({SMS_PROVIDER_PRESETS.length} Supported)
            </h2>
            <p className="text-xs text-[#6B5E52]">
              API keys and auth tokens stay safely on the server in environment secrets — never
              stored in browser code.
            </p>
          </div>
          <a
            href={activePreset.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A241D] hover:underline"
          >
            <span>{activePreset.name} Docs</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="space-y-4">
          {PROVIDER_GROUPS.map((group) => {
            const items = SMS_PROVIDER_PRESETS.filter((p) => p.group === group);
            return (
              <div key={group} className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6B5E52]">
                  {group}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                  {items.map((provider) => {
                    const selected = sms.providerId === provider.id;
                    const configured = Boolean(envStatus[provider.id]);
                    return (
                      <button
                        key={provider.id}
                        type="button"
                        onClick={() => updateSms({providerId: provider.id})}
                        className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#FFF8EB] border-[#7A241D] ring-1 ring-[#7A241D]/20'
                            : 'bg-[#FAF7F2] border-[#E4D9C8] hover:border-[#9A6F26]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[#1F1A16]">
                            {provider.name}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                              configured
                                ? 'bg-[#EDF7EE] text-[#1D5E2A]'
                                : 'bg-white text-[#6B5E52] border border-[#E4D9C8]'
                            }`}
                          >
                            {configured ? 'Ready' : provider.regionLabel}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] text-[#6B5E52]">
                          <span>{provider.supportsDlt ? 'DLT Ready' : 'Global API'}</span>
                          {selected && (
                            <span className="font-bold text-[#7A241D]">· Active</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Provider Configuration Fields */}
        <div className="pt-4 border-t border-[#F0E6D7] grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="block font-semibold text-[#1F1A16] mb-1">
                {activePreset.senderIdLabel} *
              </label>
              <input
                value={sms.senderId}
                onChange={(e) => updateSms({senderId: e.target.value})}
                placeholder={activePreset.senderIdHint}
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#1F1A16] mb-1">
                Default Country Code
              </label>
              <input
                value={sms.defaultCountryCode}
                onChange={(e) => updateSms({defaultCountryCode: e.target.value})}
                placeholder="+91"
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#1F1A16] mb-1">SMS Route</label>
              <select
                value={sms.route}
                onChange={(e) =>
                  updateSms({route: e.target.value as SmsConfig['route']})
                }
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              >
                <option value="transactional">Transactional (Orders &amp; Updates)</option>
                <option value="otp">OTP / Verification</option>
                <option value="promotional">Promotional</option>
              </select>
            </div>

            {activePreset.requiresAccountSid && (
              <div>
                <label className="block font-semibold text-[#1F1A16] mb-1">
                  {activePreset.accountSidLabel || 'Account SID / ID'}
                </label>
                <input
                  value={sms.accountSid || ''}
                  onChange={(e) => updateSms({accountSid: e.target.value})}
                  placeholder="Enter non-secret account ID"
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
            )}

            {activePreset.supportsDlt && (
              <>
                <div>
                  <label className="block font-semibold text-[#1F1A16] mb-1">
                    India DLT Entity / PE ID (Optional)
                  </label>
                  <input
                    value={sms.dltEntityId || ''}
                    onChange={(e) => updateSms({dltEntityId: e.target.value})}
                    placeholder="e.g. 1201159000000000000"
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1F1A16] mb-1">
                    Default DLT Template ID (Fallback)
                  </label>
                  <input
                    value={sms.dltTemplateDefaultId || ''}
                    onChange={(e) => updateSms({dltTemplateDefaultId: e.target.value})}
                    placeholder="Optional default template ID"
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
              </>
            )}

            {sms.providerId === 'custom_http' && (
              <>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#1F1A16] mb-1">
                    Custom HTTPS SMS Endpoint URL *
                  </label>
                  <input
                    value={sms.apiEndpointUrl || ''}
                    onChange={(e) => updateSms({apiEndpointUrl: e.target.value})}
                    placeholder={activePreset.endpointHint || 'https://api.example.com/sms/send'}
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1F1A16] mb-1">HTTP Method</label>
                  <select
                    value={sms.httpMethod || 'POST'}
                    onChange={(e) =>
                      updateSms({httpMethod: e.target.value === 'GET' ? 'GET' : 'POST'})
                    }
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  >
                    <option value="POST">POST (JSON payload)</option>
                    <option value="GET">GET (Query parameters)</option>
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#1F1A16]">
              <ShieldCheck className="w-4 h-4 text-[#7A241D]" />
              <span>Required Server Secrets ({activePreset.name})</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activePreset.envKeys.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleCopyEnvKey(key)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-[#E4D9C8] font-mono-tabular text-[11px] hover:border-[#7A241D] cursor-pointer"
                  title="Click to copy env var name"
                >
                  <span>{key}</span>
                  {copiedKey === key ? (
                    <Check className="w-3 h-3 text-[#1D5E2A]" />
                  ) : (
                    <Copy className="w-3 h-3 text-[#6B5E52]" />
                  )}
                </button>
              ))}
            </div>
            <ul className="space-y-1.5 text-[11px] text-[#4A3F35] list-disc pl-4">
              {activePreset.setupSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
            <p className="text-[11px] text-[#6B5E52] pt-1 border-t border-[#E4D9C8]">
              When server secrets are not added yet, SMS messages safely log in{' '}
              <strong>Preview Mode</strong> without interrupting checkout or order updates.
            </p>
          </div>
        </div>

        {/* Admin Alert SMS Row */}
        <div className="pt-4 border-t border-[#F0E6D7] grid grid-cols-1 md:grid-cols-3 gap-4 items-end text-xs">
          <div>
            <label className="block font-semibold text-[#1F1A16] mb-1">
              Admin Alert Mobile Number
            </label>
            <input
              value={sms.adminAlertPhone}
              onChange={(e) => updateSms({adminAlertPhone: e.target.value})}
              placeholder="+919876543210"
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <label className="flex items-center justify-between gap-3 px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] cursor-pointer">
            <span className="font-semibold text-[#1F1A16]">SMS Admin on New Order</span>
            <input
              type="checkbox"
              checked={sms.notifyAdminOnNewOrder}
              onChange={(e) => updateSms({notifyAdminOnNewOrder: e.target.checked})}
              className="accent-[#7A241D] w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between gap-3 px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] cursor-pointer">
            <span className="font-semibold text-[#1F1A16]">SMS Admin on Payment Failed</span>
            <input
              type="checkbox"
              checked={sms.notifyAdminOnPaymentFailed}
              onChange={(e) => updateSms({notifyAdminOnPaymentFailed: e.target.checked})}
              className="accent-[#7A241D] w-4 h-4"
            />
          </label>
        </div>
      </div>

      {/* Single SMS Event ON/OFF Switches & Templates */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              2. Single SMS Switches &amp; Message Templates
            </h2>
            <p className="text-xs text-[#6B5E52]">
              Turn any single SMS event ON or OFF independently, customize its message, and add
              its India DLT Template ID.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAllTriggers(true)}
              className="px-3 py-1.5 text-xs font-semibold border border-[#B6E0BA] bg-[#EDF7EE] text-[#1D5E2A] rounded-lg cursor-pointer hover:bg-[#DEF2E0]"
            >
              Turn All SMS ON
            </button>
            <button
              type="button"
              onClick={() => setAllTriggers(false)}
              className="px-3 py-1.5 text-xs font-semibold border border-[#E4D9C8] bg-[#FAF7F2] text-[#6B5E52] rounded-lg cursor-pointer hover:bg-[#EFE6DA]"
            >
              Turn All SMS OFF
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {(['Order Lifecycle', 'Payments & UPI', 'Customer & Broadcast'] as const).map(
            (category) => {
              const items = ALL_SMS_TRIGGER_META.filter((m) => m.category === category);
              return (
                <div key={category} className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6B5E52] pt-1">
                    {category}
                  </h3>
                  <div className="space-y-2">
                    {items.map((meta) => {
                      const isOn = Boolean(sms.triggers[meta.key]);
                      const tpl = sms.templates[meta.key];
                      const isOpen = expandedTrigger === meta.key;
                      const previewText = renderSmsTemplate(
                        tpl.body,
                        sampleVars,
                        settings.customShortcodes,
                      );
                      const segInfo = computeSmsSegments(previewText);

                      return (
                        <div
                          key={meta.key}
                          className={`border rounded-lg transition-colors ${
                            isOn ? 'border-[#E4D9C8] bg-[#FAF7F2]' : 'border-[#EDE4D8] bg-white opacity-85'
                          }`}
                        >
                          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTrigger(isOpen ? ('' as SmsTriggerKey) : meta.key)
                              }
                              className="text-left flex-1 min-w-[200px] cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-[#1F1A16]">
                                  {meta.label}
                                </span>
                                {tpl.dltTemplateId && (
                                  <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-white border border-[#E4D9C8] text-[#6B5E52]">
                                    DLT: {tpl.dltTemplateId}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#6B5E52] mt-0.5">
                                {meta.description}
                              </p>
                            </button>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTrigger(isOpen ? ('' as SmsTriggerKey) : meta.key)
                                }
                                className="px-2.5 py-1 text-[11px] font-semibold border border-[#E4D9C8] bg-white rounded cursor-pointer hover:border-[#1F1A16]"
                              >
                                {isOpen ? 'Hide Template' : 'Edit Template'}
                              </button>
                              <button
                                type="button"
                                onClick={() => updateTriggerEnabled(meta.key, !isOn)}
                                aria-label={`Toggle ${meta.label}`}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                                  isOn
                                    ? 'bg-[#EDF7EE] border-[#B6E0BA] text-[#1D5E2A]'
                                    : 'bg-white border-[#E4D9C8] text-[#6B5E52]'
                                }`}
                              >
                                {isOn ? (
                                  <ToggleRight className="w-4 h-4" />
                                ) : (
                                  <ToggleLeft className="w-4 h-4" />
                                )}
                                <span>{isOn ? 'ON' : 'OFF'}</span>
                              </button>
                            </div>
                          </div>

                          {isOpen && (
                            <div className="px-4 pb-4 pt-2 border-t border-[#E4D9C8] bg-white rounded-b-lg space-y-3 text-xs">
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                                  <label className="font-semibold text-[#1F1A16]">
                                    SMS Message Template
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateTriggerTemplate(meta.key, {
                                        body: DEFAULT_SMS_TEMPLATES[meta.key].body,
                                      })
                                    }
                                    className="text-[11px] font-semibold text-[#7A241D] hover:underline cursor-pointer"
                                  >
                                    Reset Default
                                  </button>
                                </div>
                                <textarea
                                  rows={3}
                                  value={tpl.body}
                                  onChange={(e) =>
                                    updateTriggerTemplate(meta.key, {body: e.target.value})
                                  }
                                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular text-xs"
                                />
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {SHORTCODE_CHIPS.map((chip) => (
                                    <button
                                      key={chip}
                                      type="button"
                                      onClick={() =>
                                        updateTriggerTemplate(meta.key, {
                                          body: `${tpl.body}${tpl.body.endsWith(' ') || !tpl.body ? '' : ' '}${chip}`,
                                        })
                                      }
                                      className="px-1.5 py-0.5 text-[10px] font-mono-tabular bg-[#FAF7F2] border border-[#E4D9C8] rounded hover:border-[#7A241D] cursor-pointer"
                                    >
                                      {chip}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                  <label className="block font-semibold text-[#1F1A16] mb-1">
                                    DLT Template ID (Optional — India)
                                  </label>
                                  <input
                                    value={tpl.dltTemplateId || ''}
                                    onChange={(e) =>
                                      updateTriggerTemplate(meta.key, {
                                        dltTemplateId: e.target.value,
                                      })
                                    }
                                    placeholder="e.g. 1207160000000000000"
                                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                                  />
                                </div>
                                <div className="bg-[#FAF7F2] border border-[#E4D9C8] rounded p-2.5">
                                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#6B5E52] mb-1">
                                    <span>Live Preview</span>
                                    <span>
                                      {segInfo.chars} chars · {segInfo.segments} SMS
                                      {segInfo.unicode ? ' (Unicode)' : ''}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#1F1A16] leading-relaxed">
                                    {previewText}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            },
          )}
        </div>
      </div>

      {/* Test SMS & Custom/Bulk SMS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handleSendTest}
          className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3.5 text-xs"
        >
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 text-[#7A241D]" />
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              Send Test SMS
            </h2>
          </div>
          <p className="text-[#6B5E52]">
            Test your active provider ({activePreset.name}) with sample order values. Save settings
            first if you changed provider or templates.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Recipient Phone *</label>
              <input
                required
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="+919876543210"
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Template Event</label>
              <select
                value={testTrigger}
                onChange={(e) => setTestTrigger(e.target.value as SmsTriggerKey)}
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              >
                {ALL_SMS_TRIGGER_META.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Optional Custom Test Message (leave blank to use template)
            </label>
            <textarea
              rows={2}
              value={testMessageOverride}
              onChange={(e) => setTestMessageOverride(e.target.value)}
              placeholder="Optional custom test SMS text..."
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <button
            type="submit"
            disabled={sendingTest}
            className="inline-flex items-center gap-2 px-4 py-2 font-semibold text-white bg-[#7A241D] hover:bg-[#621C16] rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sendingTest ? 'Sending...' : 'Send Test SMS'}</span>
          </button>
        </form>

        <form
          onSubmit={handleSendBroadcast}
          className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3.5 text-xs"
        >
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#9A6F26]" />
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              Send Custom / Bulk SMS
            </h2>
          </div>
          <p className="text-[#6B5E52]">
            Send an announcement or customer update directly from the website (up to 50 numbers per
            batch). Requires Master SMS and &ldquo;Custom / Broadcast SMS&rdquo; ON.
          </p>
          <div>
            <label className="block font-semibold mb-1">
              Phone Numbers (comma or new line separated) *
            </label>
            <textarea
              required
              rows={2}
              value={broadcastPhones}
              onChange={(e) => setBroadcastPhones(e.target.value)}
              placeholder="+919876543210, +919811112222"
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold">Message *</label>
              <span className="text-[11px] text-[#6B5E52]">
                {broadcastStats.chars} chars · {broadcastStats.segments} SMS
              </span>
            </div>
            <textarea
              required
              rows={2}
              value={broadcastMessage}
              onChange={(e) => setBroadcastMessage(e.target.value)}
              placeholder="Namaste from {{storeName}}! ..."
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <button
            type="submit"
            disabled={sendingBroadcast}
            className="inline-flex items-center gap-2 px-4 py-2 font-semibold text-white bg-[#1F1A16] hover:bg-[#3A312A] rounded-lg cursor-pointer disabled:opacity-60"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{sendingBroadcast ? 'Sending...' : 'Send Custom SMS'}</span>
          </button>
        </form>
      </div>

      {/* SMS Dispatch Log */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              SMS Dispatch Log ({smsLogs.length})
            </h2>
            <p className="text-xs text-[#6B5E52]">
              Recent SMS delivery attempts, preview entries, and disabled/failed notices.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value as 'all' | SmsDispatchLog['status'])}
              className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              <option value="all">All Statuses</option>
              <option value="sent">Sent</option>
              <option value="queued_preview">Preview Mode</option>
              <option value="disabled">Disabled</option>
              <option value="failed">Failed</option>
            </select>
            <button
              type="button"
              onClick={() => void fetchSmsStatus()}
              disabled={loadingLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E4D9C8] bg-[#FAF7F2] rounded cursor-pointer hover:border-[#1F1A16]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-xs text-[#6B5E52] bg-[#FAF7F2] rounded-lg border border-dashed border-[#E4D9C8]">
            No SMS log entries yet. Send a Test SMS above to see your gateway response.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E4D9C8] text-[11px] uppercase tracking-wider text-[#6B5E52]">
                  <th className="py-2 px-3">Time</th>
                  <th className="py-2 px-3">Phone</th>
                  <th className="py-2 px-3">Event</th>
                  <th className="py-2 px-3">Provider</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Message / Detail</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="border-b border-[#F3ECE1] hover:bg-[#FAF7F2]/60">
                    <td className="py-2.5 px-3 whitespace-nowrap text-[#6B5E52]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono-tabular font-semibold text-[#1F1A16]">
                      {log.to}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span>{log.triggerKey}</span>
                      {log.orderNumber && (
                        <span className="ml-1.5 text-[10px] font-mono-tabular text-[#7A241D]">
                          {log.orderNumber}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-[#6B5E52]">
                      {getSmsProviderPreset(log.providerId).name}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                          log.status === 'sent'
                            ? 'bg-[#EDF7EE] border-[#B6E0BA] text-[#1D5E2A]'
                            : log.status === 'queued_preview'
                              ? 'bg-[#FFF8EB] border-[#F0D5A0] text-[#8A5B0E]'
                              : log.status === 'disabled'
                                ? 'bg-[#F5F2EE] border-[#E4D9C8] text-[#6B5E52]'
                                : 'bg-[#FDECEC] border-[#F5B7B7] text-[#9A2323]'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 max-w-md">
                      <div className="text-[#1F1A16] break-words">{log.message}</div>
                      <div className="text-[10px] text-[#6B5E52] mt-0.5">{log.detail}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
