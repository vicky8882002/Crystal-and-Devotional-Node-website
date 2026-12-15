import {useEffect, useState} from 'react';
import {ArrowDown, ArrowUp, Copy, ListTree, Plus, Search, Tag, Trash2} from 'lucide-react';
import type {
  ProductSpecFieldTemplate,
  SavedProductSpecTemplate,
  StoreSettings,
} from '../../lib/storeTypes';

interface SpecTemplatesLibraryTabProps {
  settings: StoreSettings;
  saving: boolean;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onFeedback: (msg: string) => void;
}

const STARTER_SPEC_TEMPLATES: Record<
  'rudraksha' | 'brass_idol' | 'yantra_crystal' | 'apparel' | 'blank',
  Omit<SavedProductSpecTemplate, 'id' | 'createdAt' | 'updatedAt'>
> = {
  rudraksha: {
    name: 'Rudraksha & Mala Authenticity Specs',
    categoryHint: 'Rudraksha, Malas, Beads',
    tabTitle: 'Origin & Certification',
    defaultTags: ['lab-certified', 'natural-beads', 'sanctum-energized'],
    fields: [
      {key: 'origin', label: 'Origin / Source', placeholder: 'e.g. Himalayan Nepal / Java'},
      {key: 'bead_grade', label: 'Bead Diameter / Grade', placeholder: 'e.g. 18–20 mm Collectors Grade'},
      {key: 'certification', label: 'Lab Certification', placeholder: 'e.g. X-Ray & ISO Certified Lab Report'},
      {key: 'string_material', label: 'Capping / Thread Material', placeholder: 'e.g. Pure Sterling Silver / Red Silk'},
      {key: 'ruling_deity', label: 'Ruling Deity & Planet', placeholder: 'e.g. Lord Shiva / Sun'},
      {key: 'care', label: 'Care & Cleansing', placeholder: 'Keep dry, apply natural oil monthly'},
    ],
  },
  brass_idol: {
    name: 'Brass & Temple Murti Craftsmanship',
    categoryHint: 'Brass Idols, Statues, Lamps',
    tabTitle: 'Craftsmanship & Finish',
    defaultTags: ['solid-brass', 'handcrafted', 'temple-artisan'],
    fields: [
      {key: 'metal', label: 'Metal / Alloy Composition', placeholder: 'e.g. Solid Panchdhatu / Pure Brass'},
      {key: 'dimensions', label: 'Height × Width × Depth', placeholder: 'e.g. 18 cm × 11 cm × 9 cm'},
      {key: 'net_weight', label: 'Net Sculpture Weight', placeholder: 'e.g. 1.45 kg'},
      {key: 'finish', label: 'Surface Finish', placeholder: 'e.g. Antique Temple Patina'},
      {key: 'craft_origin', label: 'Artisan Region', placeholder: 'e.g. Moradabad / Swamimalai'},
    ],
  },
  yantra_crystal: {
    name: 'Yantra & Sacred Crystal Geometry',
    categoryHint: 'Yantras, Sphatik, Gemstones',
    tabTitle: 'Geometry & Energization',
    defaultTags: ['prana-pratishtha', 'sacred-geometry'],
    fields: [
      {key: 'material', label: 'Primary Material', placeholder: 'e.g. Natural Brazilian Quartz / Copper'},
      {key: 'geometry', label: 'Sacred Geometry / Etching', placeholder: 'e.g. Deep Acid-Etched Sri Chakra'},
      {key: 'placement', label: 'Recommended Direction', placeholder: 'e.g. North-East Altar facing East'},
      {key: 'mantra_day', label: 'Best Energization Day', placeholder: 'e.g. Friday Morning / Shukla Paksha'},
    ],
  },
  apparel: {
    name: 'Puja Attire & Handloom Specifications',
    categoryHint: 'Kurtas, Dhotis, Shawls',
    tabTitle: 'Fabric & Care Specs',
    defaultTags: ['handloom', 'breathable-cotton'],
    fields: [
      {key: 'fabric', label: 'Fabric & Weave', placeholder: 'e.g. 100% Pure Kora Cotton / Mulberry Silk'},
      {key: 'gsm', label: 'Fabric Weight / GSM', placeholder: 'e.g. 140 GSM'},
      {key: 'fit', label: 'Fit & Drape', placeholder: 'e.g. Relaxed Traditional Fit'},
      {key: 'wash_care', label: 'Wash Instructions', placeholder: 'Gentle cold hand wash separately'},
    ],
  },
  blank: {
    name: 'Custom Product Specification Template',
    categoryHint: 'General Products',
    tabTitle: 'Product Details',
    defaultTags: [],
    fields: [
      {key: 'material', label: 'Material / Make', placeholder: 'Enter material'},
      {key: 'dimensions', label: 'Dimensions / Size', placeholder: 'Enter dimensions'},
      {key: 'warranty', label: 'Authenticity / Guarantee', placeholder: 'Enter guarantee details'},
    ],
  },
};

export function SpecTemplatesLibraryTab({
  settings,
  saving,
  onSaveSettings,
  onFeedback,
}: SpecTemplatesLibraryTabProps) {
  const templates: SavedProductSpecTemplate[] = settings.savedProductSpecTemplates || [];
  const [selectedId, setSelectedId] = useState<string>(() => {
    try {
      return localStorage.getItem('advitya_admin_spec_tpl_id') || templates[0]?.id || '';
    } catch {
      return templates[0]?.id || '';
    }
  });
  const [search, setSearch] = useState('');

  useEffect(() => {
    try {
      if (selectedId) localStorage.setItem('advitya_admin_spec_tpl_id', selectedId);
    } catch {
      // ignore storage errors
    }
  }, [selectedId]);

  const activeEntry = templates.find((t) => t.id === selectedId) || templates[0] || null;

  async function persistTemplates(nextList: SavedProductSpecTemplate[], notice?: string) {
    await onSaveSettings({
      ...settings,
      savedProductSpecTemplates: nextList,
    });
    if (notice) onFeedback(notice);
  }

  function createFromStarter(key: keyof typeof STARTER_SPEC_TEMPLATES) {
    const starter = STARTER_SPEC_TEMPLATES[key];
    const now = new Date().toISOString();
    const created: SavedProductSpecTemplate = {
      id: `spec-tpl-${Date.now()}`,
      name: starter.name,
      categoryHint: starter.categoryHint,
      tabTitle: starter.tabTitle,
      defaultTags: starter.defaultTags ? [...starter.defaultTags] : [],
      fields: starter.fields.map((f) => ({...f})),
      createdAt: now,
      updatedAt: now,
    };
    const nextList = [created, ...templates];
    setSelectedId(created.id);
    void persistTemplates(nextList, `Created specification template "${created.name}".`);
  }

  function handleDuplicate(entry: SavedProductSpecTemplate) {
    const now = new Date().toISOString();
    const copy: SavedProductSpecTemplate = {
      ...entry,
      id: `spec-tpl-${Date.now()}`,
      name: `${entry.name} (Copy)`,
      fields: entry.fields.map((f) => ({...f})),
      defaultTags: entry.defaultTags ? [...entry.defaultTags] : undefined,
      createdAt: now,
      updatedAt: now,
    };
    setSelectedId(copy.id);
    void persistTemplates([copy, ...templates], `Duplicated template "${entry.name}".`);
  }

  function handleDelete(entry: SavedProductSpecTemplate) {
    const nextList = templates.filter((t) => t.id !== entry.id);
    if (selectedId === entry.id) {
      setSelectedId(nextList[0]?.id || '');
    }
    void persistTemplates(nextList, `Deleted specification template "${entry.name}".`);
  }

  function updateActiveLocal(patch: Partial<SavedProductSpecTemplate>, saveNow = false) {
    if (!activeEntry) return;
    const nextList = templates.map((item) =>
      item.id === activeEntry.id
        ? {...item, ...patch, updatedAt: new Date().toISOString()}
        : item,
    );
    if (saveNow) {
      void persistTemplates(nextList, `Saved "${activeEntry.name}".`);
    } else {
      void onSaveSettings({...settings, savedProductSpecTemplates: nextList});
    }
  }

  const q = search.trim().toLowerCase();
  const filtered = templates.filter(
    (t) =>
      !q ||
      t.name.toLowerCase().includes(q) ||
      (t.categoryHint || '').toLowerCase().includes(q) ||
      (t.tabTitle || '').toLowerCase().includes(q),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Product Spec &amp; Custom Tab Templates ({templates.length})
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Build reusable specification fields, custom tab titles, and default product tags (like Size Charts). Select any template inside a Product under{' '}
            <strong>Pricing, Granular Inventory, Shipping &amp; 6-Mode Tax</strong>—any blank field is automatically hidden on the public product page.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            disabled={saving}
            onClick={() => createFromStarter('rudraksha')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Rudraksha Specs</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => createFromStarter('brass_idol')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Brass / Murti</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => createFromStarter('yantra_crystal')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Yantra / Crystal</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => createFromStarter('apparel')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Apparel / Handloom</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => createFromStarter('blank')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Blank Template</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-[#E4D9C8] rounded-xl p-4 space-y-3 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C7E70] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter saved spec templates..."
              className="w-full pl-9 pr-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="p-6 text-center text-[#6B5E52] bg-[#FAF7F2] rounded-lg border border-[#E4D9C8]">
              No spec templates yet. Click any preset button above to create one in 1 click.
            </div>
          ) : (
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {filtered.map((entry) => {
                const isSelected = activeEntry?.id === entry.id;
                return (
                  <div
                    key={entry.id}
                    className={`p-3 rounded-lg border flex items-start justify-between gap-2 ${
                      isSelected ? 'border-[#7A241D] bg-[#FAF7F2]' : 'border-[#E4D9C8] bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(entry.id)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <ListTree className="w-3.5 h-3.5 text-[#7A241D] shrink-0" />
                        <p className="font-semibold text-[#1F1A16] truncate">{entry.name}</p>
                      </div>
                      <p className="text-[11px] text-[#6B5E52] mt-0.5">
                        {entry.categoryHint || 'General'} · {entry.fields.length} fields
                        {entry.tabTitle ? ` · Tab: ${entry.tabTitle}` : ''}
                      </p>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDuplicate(entry)}
                        title="Duplicate Template"
                        className="p-1.5 text-[#4A3F35] hover:text-[#1F1A16] border border-[#E4D9C8] rounded bg-white cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry)}
                        title="Delete Template"
                        className="p-1.5 text-[#7A241D] border border-[#E4D9C8] rounded bg-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-8 space-y-4">
          {!activeEntry ? (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-10 text-center text-sm text-[#6B5E52]">
              Select or create a Specification &amp; Custom Tab Template to define reusable product specification fields.
            </div>
          ) : (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
                    Editing Template: {activeEntry.name}
                  </h2>
                  <p className="text-[11px] text-[#6B5E52]">
                    Fields save automatically to your Store Database and can be loaded inside any Product.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    updateActiveLocal(
                      {
                        fields: [
                          ...activeEntry.fields,
                          {
                            key: `spec_${Date.now().toString(36)}`,
                            label: 'New Specification',
                            placeholder: 'Enter detail (leave blank to hide)',
                          },
                        ],
                      },
                      true,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Spec Field</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#4A3F35] mb-1">
                    Template Name *
                  </label>
                  <input
                    type="text"
                    value={activeEntry.name}
                    onChange={(e) => updateActiveLocal({name: e.target.value})}
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4A3F35] mb-1">
                    Category Hint
                  </label>
                  <input
                    type="text"
                    value={activeEntry.categoryHint || ''}
                    onChange={(e) => updateActiveLocal({categoryHint: e.target.value})}
                    placeholder="e.g. Rudraksha, Brass Idols"
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4A3F35] mb-1">
                    Custom Tab Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={activeEntry.tabTitle || ''}
                    onChange={(e) => updateActiveLocal({tabTitle: e.target.value})}
                    placeholder="e.g. Material & Certification"
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#4A3F35] mb-1 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#9A6F26]" />
                  <span>Default Product Tags (comma-separated, merged when applied)</span>
                </label>
                <input
                  type="text"
                  value={(activeEntry.defaultTags || []).join(', ')}
                  onChange={(e) =>
                    updateActiveLocal({
                      defaultTags: e.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="e.g. lab-certified, handmade, nepal-origin"
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>

              <div className="space-y-2.5">
                <p className="font-semibold text-[#1F1A16]">
                  Specification Fields ({activeEntry.fields.length})
                </p>
                {activeEntry.fields.length === 0 ? (
                  <p className="p-4 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#6B5E52]">
                    No fields yet. Click <strong>Add Spec Field</strong> above.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeEntry.fields.map((field, fIdx) => {
                      const patchField = (patch: Partial<ProductSpecFieldTemplate>) => {
                        const nextFields = activeEntry.fields.map((it, idx) =>
                          idx === fIdx ? {...it, ...patch} : it,
                        );
                        updateActiveLocal({fields: nextFields});
                      };
                      const moveField = (delta: number) => {
                        const to = fIdx + delta;
                        if (to < 0 || to >= activeEntry.fields.length) return;
                        const nextFields = [...activeEntry.fields];
                        const [moved] = nextFields.splice(fIdx, 1);
                        nextFields.splice(to, 0, moved);
                        updateActiveLocal({fields: nextFields});
                      };
                      return (
                        <div
                          key={`${field.key}-${fIdx}`}
                          className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                        >
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] font-semibold text-[#6B5E52] mb-0.5">
                              Field Label *
                            </label>
                            <input
                              type="text"
                              value={field.label}
                              onChange={(e) => patchField({label: e.target.value})}
                              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white font-semibold"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] font-semibold text-[#6B5E52] mb-0.5">
                              Input Hint / Placeholder
                            </label>
                            <input
                              type="text"
                              value={field.placeholder || ''}
                              onChange={(e) => patchField({placeholder: e.target.value})}
                              placeholder="Hint for admin"
                              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-semibold text-[#6B5E52] mb-0.5">
                              Default Value (Optional)
                            </label>
                            <input
                              type="text"
                              value={field.defaultValue || ''}
                              onChange={(e) => patchField({defaultValue: e.target.value})}
                              placeholder="Leave blank if per-product"
                              className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                            />
                          </div>
                          <div className="sm:col-span-1 flex items-center justify-end gap-1 pt-3 sm:pt-4">
                            <button
                              type="button"
                              disabled={fIdx === 0}
                              onClick={() => moveField(-1)}
                              className="p-1 border border-[#E4D9C8] rounded bg-white disabled:opacity-40 cursor-pointer"
                              aria-label="Move field up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={fIdx === activeEntry.fields.length - 1}
                              onClick={() => moveField(1)}
                              className="p-1 border border-[#E4D9C8] rounded bg-white disabled:opacity-40 cursor-pointer"
                              aria-label="Move field down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveLocal({
                                  fields: activeEntry.fields.filter((_, idx) => idx !== fIdx),
                                })
                              }
                              className="p-1 border border-[#E4D9C8] rounded bg-white text-[#7A241D] cursor-pointer"
                              aria-label="Remove field"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
