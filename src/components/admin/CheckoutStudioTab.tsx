import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  CHECKOUT_THEME_PRESETS,
  DEFAULT_BILLING_FIELDS,
  DEFAULT_CHECKOUT_PAGE_CONFIG,
  DEFAULT_SHIPPING_FIELDS,
  getCheckoutThemePreset,
  resolveCommercePalette,
  sanitizeCheckoutPageConfig,
  type AddressFieldConfig,
  type AddressFieldSection,
  type AddressFieldType,
  type BillingAddressMode,
  type CheckoutLayoutFamily,
  type CheckoutPageConfig,
} from '../../lib/cartCheckoutThemes.ts';
import type {StoreSettings} from '../../lib/storeTypes.ts';

interface CheckoutStudioTabProps {
  settings: StoreSettings;
  setSettings: React.Dispatch<React.SetStateAction<StoreSettings | null>>;
  saving: boolean;
  onSaveSettings: (nextSettings: StoreSettings) => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

const FAMILY_LABELS: Array<{id: 'all' | CheckoutLayoutFamily; label: string}> = [
  {id: 'all', label: 'All 100 Themes'},
  {id: 'classic_two_col', label: 'Two-Column'},
  {id: 'focused_single', label: 'Single Column'},
  {id: 'split_summary_dark', label: 'Left Summary'},
  {id: 'editorial_clean', label: 'Editorial Clean'},
  {id: 'stepped_cards', label: 'Stepped Cards'},
  {id: 'compact_express', label: 'Express'},
  {id: 'boxed_enterprise', label: 'Enterprise'},
  {id: 'soft_elevated', label: 'Soft Elevated'},
  {id: 'heritage_brass', label: 'Heritage Sanctum'},
  {id: 'minimal_line', label: 'Minimal Line'},
];

export function CheckoutStudioTab({
  settings,
  setSettings,
  saving,
  onSaveSettings,
  onFeedback,
  onError,
}: CheckoutStudioTabProps) {
  const [draft, setDraft] = useState<CheckoutPageConfig>(() =>
    sanitizeCheckoutPageConfig(settings.checkoutPageConfig || DEFAULT_CHECKOUT_PAGE_CONFIG),
  );
  const [familyFilter, setFamilyFilter] = useState<'all' | CheckoutLayoutFamily>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [fieldSection, setFieldSection] = useState<AddressFieldSection>('shipping');

  // New Field Composer state
  const [newLabel, setNewLabel] = useState('');
  const [newKey, setNewKey] = useState('');
  const [newPlaceholder, setNewPlaceholder] = useState('');
  const [newType, setNewType] = useState<AddressFieldType>('text');
  const [newWidth, setNewWidth] = useState<'full' | 'half'>('half');
  const [newRequired, setNewRequired] = useState(false);
  const [newOptionsText, setNewOptionsText] = useState('');

  useEffect(() => {
    setDraft(
      sanitizeCheckoutPageConfig(settings.checkoutPageConfig || DEFAULT_CHECKOUT_PAGE_CONFIG),
    );
  }, [settings.checkoutPageConfig]);

  const activePreset = useMemo(() => getCheckoutThemePreset(draft.themeId), [draft.themeId]);
  const activePalette = useMemo(
    () => resolveCommercePalette(activePreset.palette, draft),
    [activePreset, draft],
  );

  const filteredThemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CHECKOUT_THEME_PRESETS.filter((preset) => {
      if (familyFilter !== 'all' && preset.family !== familyFilter) return false;
      if (!q) return true;
      return `${preset.code} ${preset.name} ${preset.familyLabel} ${preset.paletteName}`
        .toLowerCase()
        .includes(q);
    });
  }, [familyFilter, searchQuery]);

  const activeFields =
    fieldSection === 'shipping' ? draft.shippingFields : draft.billingFields;

  function updateField<K extends keyof CheckoutPageConfig>(key: K, value: CheckoutPageConfig[K]) {
    setDraft((prev) => ({...prev, [key]: value}));
  }

  function setFieldsForSection(section: AddressFieldSection, next: AddressFieldConfig[]) {
    const normalized = next.map((f, idx) => ({...f, section, order: idx + 1}));
    if (section === 'shipping') {
      setDraft((prev) => ({...prev, shippingFields: normalized}));
    } else {
      setDraft((prev) => ({...prev, billingFields: normalized}));
    }
  }

  function handleUpdateAddressField(
    id: string,
    patch: Partial<AddressFieldConfig>,
  ) {
    setFieldsForSection(
      fieldSection,
      activeFields.map((f) => (f.id === id ? {...f, ...patch} : f)),
    );
  }

  function handleDeleteAddressField(id: string) {
    if (activeFields.length <= 1) {
      onError('Keep at least one address field in this section.');
      return;
    }
    setFieldsForSection(
      fieldSection,
      activeFields.filter((f) => f.id !== id),
    );
  }

  function handleMoveAddressField(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= activeFields.length) return;
    const copy = [...activeFields];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setFieldsForSection(fieldSection, copy);
  }

  function handleAddAddressField() {
    const label = newLabel.trim();
    if (!label) {
      onError('Enter a field label before adding.');
      return;
    }
    const baseKey = (newKey.trim() || label)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || `custom_${Date.now()}`;
    let finalKey = baseKey;
    let suffix = 2;
    while (activeFields.some((f) => f.key === finalKey)) {
      finalKey = `${baseKey}_${suffix++}`;
    }
    const parsedOptions =
      newType === 'select'
        ? newOptionsText
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : undefined;
    const created: AddressFieldConfig = {
      id: `${fieldSection}-${finalKey}-${Date.now()}`,
      key: finalKey,
      label,
      placeholder: newPlaceholder.trim(),
      type: newType,
      required: newRequired,
      enabled: true,
      width: newWidth,
      ...(parsedOptions && parsedOptions.length > 0 ? {options: parsedOptions} : {}),
      section: fieldSection,
      isCustom: true,
      order: activeFields.length + 1,
    };
    setFieldsForSection(fieldSection, [...activeFields, created]);
    setNewLabel('');
    setNewKey('');
    setNewPlaceholder('');
    setNewOptionsText('');
    setNewRequired(false);
    onFeedback(`Added "${label}" to ${fieldSection === 'shipping' ? 'Shipping' : 'Billing'} Address fields.`);
  }

  async function handleSave() {
    try {
      const clean = sanitizeCheckoutPageConfig(draft);
      setDraft(clean);
      const nextSettings: StoreSettings = {...settings, checkoutPageConfig: clean};
      setSettings(nextSettings);
      await onSaveSettings(nextSettings);
      onFeedback(
        `Saved Checkout Page settings (Theme ${activePreset.code} — ${activePreset.name}).`,
      );
    } catch {
      onError('Could not save Checkout Page settings.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
            Checkout Studio (100 Themes &amp; Address Fields)
          </h2>
          <p className="text-xs text-[#6B5E52] mt-1">
            Customize the dedicated <code className="px-1 py-0.5 bg-[#FAF7F2] rounded">/checkout</code>{' '}
            page independently from Cart — 100 themes, billing mode (same or separate), and add/edit/delete address fields.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/checkout"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1A16] bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg hover:bg-[#F3ECE1] whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open /checkout</span>
          </a>
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_CHECKOUT_PAGE_CONFIG)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#6B5E52] border border-[#E4D9C8] rounded-lg hover:bg-[#FAF7F2] cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-lg disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Checkout Page'}</span>
          </button>
        </div>
      </div>

      {/* Shipping & Billing Address Field Builder */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4D9C8]">
          <div>
            <h3 className="text-base font-bold text-[#1F1A16]">
              Shipping &amp; Billing Address Mode + Field Builder
            </h3>
            <p className="text-xs text-[#6B5E52] mt-0.5">
              Choose whether customers can keep billing &amp; shipping the same or separate, then add, edit, reorder, or delete any field.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['same_toggle', 'Same/Separate Toggle'],
                ['always_separate', 'Always Separate'],
                ['same_only', 'Shipping Only'],
              ] as Array<[BillingAddressMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => updateField('billingMode', mode)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap cursor-pointer ${
                  draft.billingMode === mode
                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                    : 'bg-[#FAF7F2] text-[#4A3F35] border-[#E4D9C8]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {draft.billingMode === 'same_toggle' && (
          <div className="flex flex-wrap items-center gap-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg p-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1A16] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.defaultBillingSameAsShipping}
                onChange={(e) => updateField('defaultBillingSameAsShipping', e.target.checked)}
                className="w-4 h-4 accent-[#7A241D]"
              />
              <span>Default to &ldquo;Billing same as shipping&rdquo; checked</span>
            </label>
            <input
              type="text"
              value={draft.billingSameCheckboxLabel}
              onChange={(e) => updateField('billingSameCheckboxLabel', e.target.value)}
              placeholder="Checkbox label"
              className="flex-1 min-w-[220px] px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
            />
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFieldSection('shipping')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap cursor-pointer ${
                fieldSection === 'shipping'
                  ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                  : 'bg-[#FAF7F2] text-[#4A3F35] border-[#E4D9C8]'
              }`}
            >
              Shipping Address Fields ({draft.shippingFields.length})
            </button>
            <button
              type="button"
              onClick={() => setFieldSection('billing')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap cursor-pointer ${
                fieldSection === 'billing'
                  ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                  : 'bg-[#FAF7F2] text-[#4A3F35] border-[#E4D9C8]'
              }`}
            >
              Billing Address Fields ({draft.billingFields.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              setFieldsForSection(
                fieldSection,
                fieldSection === 'shipping' ? DEFAULT_SHIPPING_FIELDS : DEFAULT_BILLING_FIELDS,
              )
            }
            className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
          >
            Reset {fieldSection === 'shipping' ? 'Shipping' : 'Billing'} Default Fields
          </button>
        </div>

        {/* Field List */}
        <div className="space-y-2.5">
          {activeFields.map((field, idx) => (
            <div
              key={field.id}
              className={`p-3 rounded-lg border transition-colors ${
                field.enabled
                  ? 'bg-[#FAF7F2] border-[#E4D9C8]'
                  : 'bg-[#F5F2EE] border-dashed border-[#D1C6B6] opacity-70'
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                <div className="md:col-span-3 space-y-1">
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => handleUpdateAddressField(field.id, {label: e.target.value})}
                    aria-label="Field label"
                    className="w-full px-2 py-1 text-xs font-semibold border border-[#E4D9C8] rounded bg-white"
                  />
                  <p className="text-[10px] text-[#6B5E52] font-mono-tabular">key: {field.key}</p>
                </div>
                <div className="md:col-span-3">
                  <input
                    type="text"
                    value={field.placeholder}
                    onChange={(e) =>
                      handleUpdateAddressField(field.id, {placeholder: e.target.value})
                    }
                    placeholder="Placeholder"
                    className="w-full px-2 py-1 text-xs border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <select
                    value={field.type}
                    onChange={(e) =>
                      handleUpdateAddressField(field.id, {
                        type: e.target.value as AddressFieldType,
                      })
                    }
                    className="w-full px-2 py-1 text-xs border border-[#E4D9C8] rounded bg-white"
                  >
                    <option value="text">Text</option>
                    <option value="email">Email</option>
                    <option value="tel">Phone</option>
                    <option value="textarea">Textarea</option>
                    <option value="select">Dropdown</option>
                  </select>
                </div>
                <div className="md:col-span-1">
                  <select
                    value={field.width}
                    onChange={(e) =>
                      handleUpdateAddressField(field.id, {
                        width: e.target.value as 'full' | 'half',
                      })
                    }
                    className="w-full px-2 py-1 text-xs border border-[#E4D9C8] rounded bg-white"
                  >
                    <option value="half">Half</option>
                    <option value="full">Full</option>
                  </select>
                </div>
                <div className="md:col-span-3 flex flex-wrap items-center justify-end gap-2">
                  <label className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.enabled}
                      onChange={(e) =>
                        handleUpdateAddressField(field.id, {enabled: e.target.checked})
                      }
                      className="w-3.5 h-3.5 accent-[#7A241D]"
                    />
                    On
                  </label>
                  <label className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) =>
                        handleUpdateAddressField(field.id, {required: e.target.checked})
                      }
                      className="w-3.5 h-3.5 accent-[#7A241D]"
                    />
                    Req
                  </label>
                  <button
                    type="button"
                    onClick={() => handleMoveAddressField(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move field up"
                    className="p-1 rounded border border-[#E4D9C8] bg-white disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveAddressField(idx, 1)}
                    disabled={idx === activeFields.length - 1}
                    aria-label="Move field down"
                    className="p-1 rounded border border-[#E4D9C8] bg-white disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddressField(field.id)}
                    aria-label={`Delete ${field.label}`}
                    className="p-1 rounded border border-[#E4D9C8] bg-white text-[#7A241D] hover:bg-[#FDF2F2] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {field.type === 'select' && (
                <div className="mt-2 pt-2 border-t border-[#E4D9C8]">
                  <input
                    type="text"
                    value={(field.options || []).join(', ')}
                    onChange={(e) =>
                      handleUpdateAddressField(field.id, {
                        options: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Dropdown options separated by comma (e.g. Home, Office, Temple)"
                    className="w-full px-2.5 py-1 text-xs border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Add New Address Field Form */}
        <div className="p-4 rounded-lg border border-dashed border-[#CDBEAA] bg-[#FDFBF7] space-y-3">
          <p className="text-xs font-bold text-[#7A241D] flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            Add New {fieldSection === 'shipping' ? 'Shipping' : 'Billing'} Field
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Label (e.g. Landmark / GSTIN)"
              className="lg:col-span-2 px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
            />
            <input
              type="text"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              placeholder="Key (optional)"
              className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
            />
            <input
              type="text"
              value={newPlaceholder}
              onChange={(e) => setNewPlaceholder(e.target.value)}
              placeholder="Placeholder"
              className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as AddressFieldType)}
              className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
            >
              <option value="text">Text</option>
              <option value="email">Email</option>
              <option value="tel">Phone</option>
              <option value="textarea">Textarea</option>
              <option value="select">Dropdown</option>
            </select>
            <select
              value={newWidth}
              onChange={(e) => setNewWidth(e.target.value as 'full' | 'half')}
              className="px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
            >
              <option value="half">Half Width</option>
              <option value="full">Full Width</option>
            </select>
          </div>
          {newType === 'select' && (
            <input
              type="text"
              value={newOptionsText}
              onChange={(e) => setNewOptionsText(e.target.value)}
              placeholder="Dropdown options separated by comma (e.g. Home, Office, Other)"
              className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
            />
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4A3F35] cursor-pointer">
              <input
                type="checkbox"
                checked={newRequired}
                onChange={(e) => setNewRequired(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#7A241D]"
              />
              <span>Required field</span>
            </label>
            <button
              type="button"
              onClick={handleAddAddressField}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1F1A16] hover:bg-[#332B24] rounded-md cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Field</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Mini Checkout Theme Preview */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6B5E52]">
            Live Checkout Theme Preview · {activePreset.code} ({activePreset.name})
          </span>
          <span className="text-[11px] text-[#6B5E52]">
            Summary: {activePreset.summaryPosition} · Inputs: {activePreset.inputStyle} · Border:{' '}
            {activePreset.cardBorderStyle}
          </span>
        </div>
        <div
          style={{backgroundColor: activePalette.pageBg, borderColor: activePalette.border, color: activePalette.text}}
          className={`p-4 border ${activePreset.radiusClass}`}
        >
          <div
            className={`grid gap-3 ${
              activePreset.summaryPosition === 'top' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'
            }`}
          >
            <div
              style={{backgroundColor: activePalette.surfaceBg, borderColor: activePalette.border}}
              className={`border ${activePreset.radiusClass} p-3 space-y-2 ${
                activePreset.summaryPosition === 'top' ? '' : 'md:col-span-2'
              } ${activePreset.summaryPosition === 'left' ? 'md:order-2' : ''}`}
            >
              <p className="text-xs font-semibold">{draft.shippingHeading}</p>
              <div className="grid grid-cols-2 gap-1.5">
                <div style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}} className="h-6 border rounded-xs" />
                <div style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}} className="h-6 border rounded-xs" />
                <div style={{backgroundColor: activePalette.subtleBg, borderColor: activePalette.border}} className="h-6 col-span-2 border rounded-xs" />
              </div>
              <p className="text-[10px] pt-1 font-medium" style={{color: activePalette.muted}}>
                {draft.billingMode === 'always_separate'
                  ? 'Billing: Always separate fields'
                  : draft.billingMode === 'same_only'
                    ? 'Billing: Same as shipping'
                    : 'Billing: Same / Separate checkbox'}
              </p>
            </div>
            <div
              style={{backgroundColor: activePalette.surfaceBg, borderColor: activePalette.border}}
              className={`border ${activePreset.radiusClass} p-3 space-y-2 ${
                activePreset.summaryPosition === 'left' ? 'md:order-1' : ''
              }`}
            >
              <p className="text-xs font-semibold">{draft.summaryHeading}</p>
              <div className="flex justify-between text-xs font-bold">
                <span>Total</span>
                <span>₹2,499</span>
              </div>
              <div
                style={{backgroundColor: activePalette.accent, color: activePalette.accentText}}
                className={`py-1.5 text-center text-[11px] font-semibold ${activePreset.radiusClass}`}
              >
                {draft.placeOrderButtonText || 'Place Order'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 100 Checkout Themes Gallery */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#1F1A16]">
            Choose From 100 Checkout Page Themes ({filteredThemes.length} shown)
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#6B5E52] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search theme name or code..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#E4D9C8] rounded-lg bg-[#FAF7F2]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FAMILY_LABELS.map((fam) => {
            const active = familyFilter === fam.id;
            return (
              <button
                key={fam.id}
                type="button"
                onClick={() => setFamilyFilter(fam.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#7A241D] text-white border-[#7A241D]'
                    : 'bg-[#FAF7F2] text-[#4A3F35] border-[#E4D9C8] hover:border-[#9A6F26]'
                }`}
              >
                {fam.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
          {filteredThemes.map((preset) => {
            const selected = draft.themeId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => updateField('themeId', preset.id)}
                className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                  selected
                    ? 'border-[#7A241D] ring-2 ring-[#7A241D]/20 bg-[#FDF7F2]'
                    : 'border-[#E4D9C8] hover:border-[#9A6F26] bg-white'
                }`}
              >
                <div
                  style={{backgroundColor: preset.palette.pageBg, borderColor: preset.palette.border}}
                  className="h-14 rounded border p-1.5 flex flex-col justify-between mb-2"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span style={{backgroundColor: preset.palette.headerBg}} className="h-2 w-10 rounded-xs" />
                    <span style={{backgroundColor: preset.palette.accent}} className="w-3 h-3 rounded-full" />
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span
                      style={{backgroundColor: preset.palette.surfaceBg, borderColor: preset.palette.border}}
                      className={`h-6 col-span-2 border rounded-xs ${
                        preset.summaryPosition === 'left' ? 'order-2' : ''
                      }`}
                    />
                    <span
                      style={{backgroundColor: preset.palette.accent}}
                      className={`h-6 rounded-xs ${
                        preset.summaryPosition === 'left' ? 'order-1' : ''
                      }`}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-[#7A241D] tabular-nums">{preset.code}</span>
                  {selected && <Check className="w-3.5 h-3.5 text-[#7A241D]" />}
                </div>
                <p className="text-[11px] font-semibold text-[#1F1A16] truncate">{preset.familyLabel}</p>
                <p className="text-[10px] text-[#6B5E52] truncate">{preset.paletteName}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Colors + Copy & Toggles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1F1A16] flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-[#7A241D]" />
              Custom Checkout Colors Override
            </h3>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.customColorsEnabled}
                onChange={(e) => updateField('customColorsEnabled', e.target.checked)}
                className="w-4 h-4 accent-[#7A241D]"
              />
              <span>Enable</span>
            </label>
          </div>
          <div className={`grid grid-cols-2 gap-3 ${draft.customColorsEnabled ? '' : 'opacity-50 pointer-events-none'}`}>
            {(
              [
                ['customPageBg', 'Page Background'],
                ['customSurfaceBg', 'Card Surface'],
                ['customAccentColor', 'Accent / Button'],
                ['customAccentTextColor', 'Button Text'],
                ['customTextColor', 'Body Text'],
                ['customBorderColor', 'Borders'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="space-y-1 text-xs font-medium text-[#4A3F35]">
                <span>{label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={draft[key]}
                    onChange={(e) => updateField(key, e.target.value)}
                    className="w-8 h-8 rounded border border-[#E4D9C8] cursor-pointer"
                  />
                  <input
                    type="text"
                    value={draft[key]}
                    onChange={(e) => updateField(key, e.target.value)}
                    className="flex-1 px-2 py-1 text-xs font-mono-tabular border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#1F1A16]">Checkout Headings &amp; Visibility</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-medium text-[#4A3F35] space-y-1">
              <span>Page Title</span>
              <input
                type="text"
                value={draft.pageTitle}
                onChange={(e) => updateField('pageTitle', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
            <label className="text-xs font-medium text-[#4A3F35] space-y-1">
              <span>Place Order Button</span>
              <input
                type="text"
                value={draft.placeOrderButtonText}
                onChange={(e) => updateField('placeOrderButtonText', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
            <label className="text-xs font-medium text-[#4A3F35] space-y-1">
              <span>Shipping Section Title</span>
              <input
                type="text"
                value={draft.shippingHeading}
                onChange={(e) => updateField('shippingHeading', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
            <label className="text-xs font-medium text-[#4A3F35] space-y-1">
              <span>Billing Section Title</span>
              <input
                type="text"
                value={draft.billingHeading}
                onChange={(e) => updateField('billingHeading', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
            <label className="text-xs font-medium text-[#4A3F35] space-y-1">
              <span>Payment Section Title</span>
              <input
                type="text"
                value={draft.paymentHeading}
                onChange={(e) => updateField('paymentHeading', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
            <label className="text-xs font-medium text-[#4A3F35] space-y-1">
              <span>Summary Section Title</span>
              <input
                type="text"
                value={draft.summaryHeading}
                onChange={(e) => updateField('summaryHeading', e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E4D9C8]">
            {(
              [
                ['showCouponBox', 'Coupon Box'],
                ['showOrderNotes', 'Order Notes Field'],
                ['showStickySummary', 'Sticky Order Summary'],
                ['showCurrencySwitcher', 'Currency Switcher'],
                ['showTrustBadges', 'Trust Badges'],
                ['showSavedAddresses', 'Saved Addresses'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2 text-xs text-[#4A3F35] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft[key]}
                  onChange={(e) => updateField(key, e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#7A241D]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
