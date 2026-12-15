import {useEffect, useState} from 'react';
import {Copy, Plus, Ruler, Search, Trash2} from 'lucide-react';
import type {ProductSizeChart, SavedSizeChartEntry, StoreSettings} from '../../lib/storeTypes';
import {SizeChartEditorPanel} from './CommerceStudioAndSizeChartEditors';

interface SizeChartsLibraryTabProps {
  settings: StoreSettings;
  saving: boolean;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onFeedback: (msg: string) => void;
}

const CHART_TEMPLATES: Record<
  'shoes' | 'shirt' | 'kurta' | 'ring_mala',
  {name: string; hint: string; chart: ProductSizeChart}
> = {
  shoes: {
    name: 'Footwear / Leather & Wooden Paduka Size Guide',
    hint: 'Shoes, Paduka, Footwear',
    chart: {
      enabled: true,
      presetKey: 'shoes',
      title: 'Footwear Size Guide (UK / India / US / EU)',
      unitNote: 'Measure heel-to-toe length on paper while standing.',
      columns: ['UK / India', 'US Size', 'EU Size', 'Foot Length (cm)'],
      rows: [
        ['6', '7', '40', '24.6'],
        ['7', '8', '41', '25.4'],
        ['8', '9', '42', '26.2'],
        ['9', '10', '43', '27.1'],
        ['10', '11', '44', '27.9'],
      ],
    },
  },
  shirt: {
    name: 'Men & Unisex Shirts / Kurtas Chest Guide',
    hint: 'Shirts, Apparel, Kurtas',
    chart: {
      enabled: true,
      presetKey: 'shirt',
      title: 'Standard Garment Measurement Guide',
      unitNote: 'Garment measurements in inches across chest.',
      columns: ['Size', 'Chest (in)', 'Shoulder (in)', 'Length (in)'],
      rows: [
        ['S', '38', '17.0', '27.5'],
        ['M', '40', '17.8', '28.5'],
        ['L', '42', '18.5', '29.5'],
        ['XL', '44', '19.3', '30.5'],
        ['XXL', '46', '20.0', '31.5'],
      ],
    },
  },
  kurta: {
    name: 'Ethnic / Silk Puja Shawl & Dhoti Guide',
    hint: 'Puja Dhoti, Shawls, Ethnic',
    chart: {
      enabled: true,
      presetKey: 'kurta_ethnic',
      title: 'Ritual Attire & Shawl Dimensions',
      unitNote: 'Handloom tolerances +/- 0.5 inch.',
      columns: ['Variant', 'Length (cm)', 'Width (cm)'],
      rows: [
        ['Standard Angavastram', '200', '100'],
        ['Dhoti Set (4 Yard)', '365', '127'],
        ['Grand Shawl', '225', '112'],
      ],
    },
  },
  ring_mala: {
    name: 'Rudraksha Bead & Mala / Ring Size Guide',
    hint: 'Rudraksha, Malas, Rings',
    chart: {
      enabled: true,
      presetKey: 'ring_mala',
      title: 'Bead Diameter & Mala Fit Reference',
      unitNote: 'Natural Nepal & Java Rudraksha sizing.',
      columns: ['Bead Grade', 'Diameter (mm)', '108-Bead Loop Length'],
      rows: [
        ['Chikna / Small', '12–14 mm', '68 cm (chest height)'],
        ['Madhyam / Standard', '16–18 mm', '78 cm (heart chakra)'],
        ['Collector / Large', '20–24 mm', '88 cm (navel length)'],
      ],
    },
  },
};

export function SizeChartsLibraryTab({
  settings,
  saving,
  onSaveSettings,
  onFeedback,
}: SizeChartsLibraryTabProps) {
  const savedCharts: SavedSizeChartEntry[] = settings.savedSizeCharts || [];
  const [selectedId, setSelectedId] = useState<string>(() => {
    try {
      return localStorage.getItem('advitya_admin_size_chart_id') || savedCharts[0]?.id || '';
    } catch {
      return savedCharts[0]?.id || '';
    }
  });
  useEffect(() => {
    try {
      if (selectedId) localStorage.setItem('advitya_admin_size_chart_id', selectedId);
    } catch {
      // ignore storage error
    }
  }, [selectedId]);
  const [search, setSearch] = useState('');

  const activeEntry = savedCharts.find((c) => c.id === selectedId) || savedCharts[0] || null;

  async function persistCharts(nextList: SavedSizeChartEntry[], notice?: string) {
    const nextSettings: StoreSettings = {
      ...settings,
      savedSizeCharts: nextList,
    };
    await onSaveSettings(nextSettings);
    if (notice) onFeedback(notice);
  }

  function handleCreateTemplate(templateKey: keyof typeof CHART_TEMPLATES) {
    const tpl = CHART_TEMPLATES[templateKey];
    const now = new Date().toISOString();
    const created: SavedSizeChartEntry = {
      id: `sc-${Date.now()}`,
      name: tpl.name,
      categoryHint: tpl.hint,
      chart: {
        ...tpl.chart,
        columns: [...tpl.chart.columns],
        rows: tpl.chart.rows.map((r) => [...r]),
      },
      createdAt: now,
      updatedAt: now,
    };
    const nextList = [created, ...savedCharts];
    setSelectedId(created.id);
    void persistCharts(nextList, `Created reusable Size Chart "${created.name}".`);
  }

  function handleDuplicate(entry: SavedSizeChartEntry) {
    const now = new Date().toISOString();
    const copy: SavedSizeChartEntry = {
      ...entry,
      id: `sc-${Date.now()}`,
      name: `${entry.name} (Copy)`,
      chart: {
        ...entry.chart,
        columns: [...entry.chart.columns],
        rows: entry.chart.rows.map((r) => [...r]),
      },
      createdAt: now,
      updatedAt: now,
    };
    const nextList = [copy, ...savedCharts];
    setSelectedId(copy.id);
    void persistCharts(nextList, `Duplicated size chart "${entry.name}".`);
  }

  function handleDelete(entry: SavedSizeChartEntry) {
    const nextList = savedCharts.filter((c) => c.id !== entry.id);
    if (selectedId === entry.id) {
      setSelectedId(nextList[0]?.id || '');
    }
    void persistCharts(nextList, `Deleted size chart "${entry.name}".`);
  }

  function handleUpdateActive(patch: Partial<SavedSizeChartEntry>) {
    if (!activeEntry) return;
    const nextList = savedCharts.map((item) =>
      item.id === activeEntry.id
        ? {...item, ...patch, updatedAt: new Date().toISOString()}
        : item,
    );
    void persistCharts(nextList);
  }

  const q = search.trim().toLowerCase();
  const filtered = savedCharts.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      (c.categoryHint || '').toLowerCase().includes(q),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Saved Size Charts Library ({savedCharts.length})
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Create reusable size guides for Shoes, Shirts, Ethnic Wear, Malas &amp; Rings. Link any saved chart directly inside individual Product Editors or duplicate existing ones in 1 click.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleCreateTemplate('shoes')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Shoes Chart</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleCreateTemplate('shirt')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Shirt Chart</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleCreateTemplate('kurta')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Ethnic Chart</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleCreateTemplate('ring_mala')}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Mala / Bead Chart</span>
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
              placeholder="Filter saved size charts..."
              className="w-full pl-9 pr-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="p-6 text-center text-[#6B5E52] bg-[#FAF7F2] rounded-lg border border-[#E4D9C8]">
              No saved size charts yet. Click one of the template buttons above to create your first reusable size guide.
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
                        <Ruler className="w-3.5 h-3.5 text-[#7A241D] shrink-0" />
                        <p className="font-semibold text-[#1F1A16] truncate">{entry.name}</p>
                      </div>
                      <p className="text-[11px] text-[#6B5E52] mt-0.5">
                        {entry.categoryHint || 'General'} · {entry.chart.rows.length} rows
                      </p>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDuplicate(entry)}
                        title="Duplicate Size Chart"
                        className="p-1.5 text-[#4A3F35] hover:text-[#1F1A16] border border-[#E4D9C8] rounded bg-white cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry)}
                        title="Delete Size Chart"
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
              Select or create a Size Chart to customize its rows, columns, and category hints.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-white border border-[#E4D9C8] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#4A3F35] mb-1">
                    Library Chart Name *
                  </label>
                  <input
                    type="text"
                    value={activeEntry.name}
                    onChange={(e) => handleUpdateActive({name: e.target.value})}
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#4A3F35] mb-1">
                    Category Hint (e.g. Footwear, Apparel, Rings)
                  </label>
                  <input
                    type="text"
                    value={activeEntry.categoryHint || ''}
                    onChange={(e) => handleUpdateActive({categoryHint: e.target.value})}
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
              </div>

              <SizeChartEditorPanel
                heading={`Editing: ${activeEntry.name}`}
                subtitle="Changes auto-save to your Store Database and update linked products."
                value={activeEntry.chart}
                onChange={(nextChart) =>
                  handleUpdateActive({
                    chart: nextChart || {
                      enabled: true,
                      presetKey: 'custom',
                      title: activeEntry.name,
                      columns: ['Size', 'Measurement'],
                      rows: [['M', 'Standard']],
                    },
                  })
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
