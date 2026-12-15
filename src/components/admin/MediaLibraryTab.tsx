import {type ChangeEvent, type FormEvent, useCallback, useEffect, useState} from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Link2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {MediaAssetItem} from '../../lib/storeTypes';
import {readFileAsDataUrlSafe} from '../../lib/safeFileRead';
import {ResilientImage} from '../ResilientImage';

interface MediaLibraryTabProps {
  token: string;
  initialItems?: MediaAssetItem[];
  onMediaUpdated?: (items: MediaAssetItem[]) => void;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

export function MediaLibraryTab({
  token,
  initialItems,
  onMediaUpdated,
  onFeedback,
  onError,
}: MediaLibraryTabProps) {
  const [items, setItems] = useState<MediaAssetItem[]>(initialItems || []);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'image' | 'video'>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<MediaAssetItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAlt, setEditAlt] = useState('');
  const [editFolder, setEditFolder] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  const [extUrl, setExtUrl] = useState('');
  const [extTitle, setExtTitle] = useState('');
  const [extType, setExtType] = useState<'image' | 'video'>('image');
  const [addingExt, setAddingExt] = useState(false);

  const [vaultInfo, setVaultInfo] = useState<{
    vaultCount: number;
    uploadsDir: string;
    uploadsIsInsideRepo: boolean;
  } | null>(null);
  const [restoringVault, setRestoringVault] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [importingZip, setImportingZip] = useState(false);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/media', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (res.ok) {
        const data = (await res.json()) as {
          media?: MediaAssetItem[];
          vaultCount?: number;
          uploadsDir?: string;
          uploadsIsInsideRepo?: boolean;
        };
        const list = Array.isArray(data.media) ? data.media : [];
        setItems(list);
        if (typeof data.vaultCount === 'number' || data.uploadsDir) {
          setVaultInfo({
            vaultCount: Number(data.vaultCount || 0),
            uploadsDir: data.uploadsDir || './uploads',
            uploadsIsInsideRepo: Boolean(data.uploadsIsInsideRepo),
          });
        }
        onMediaUpdated?.(list);
      }
    } catch {
      onError('Could not load Media Library from server.');
    } finally {
      setLoading(false);
    }
  }, [token, onMediaUpdated, onError]);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  function openInspector(item: MediaAssetItem) {
    setSelected(item);
    setEditTitle(item.title || '');
    setEditAlt(item.altText || '');
    setEditFolder(item.folder || 'general');
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    onError('');
    let uploadedCount = 0;
    try {
      for (const file of files) {
        const isVideo = file.type.startsWith('video/');
        const dataBase64 = await readFileAsDataUrlSafe(file, isVideo ? 20 : 5);
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            filename: file.name,
            dataBase64,
            title: file.name.replace(/\.[^.]+$/, ''),
            folder: isVideo ? 'videos' : 'uploads',
          }),
        });
        const data = (await res.json()) as {mediaItem?: MediaAssetItem; error?: string};
        if (!res.ok) {
          throw new Error(data.error || `Upload failed for ${file.name}.`);
        }
        uploadedCount += 1;
      }
      await loadMedia();
      onFeedback(`Uploaded ${uploadedCount} media file(s) to Media Library & database.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Media upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleAddExternalUrl(e: FormEvent) {
    e.preventDefault();
    if (!extUrl.trim()) return;
    setAddingExt(true);
    onError('');
    try {
      const res = await fetch('/api/admin/media', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          url: extUrl.trim(),
          title: extTitle.trim() || undefined,
          mediaType: extType,
          folder: 'external',
        }),
      });
      const data = (await res.json()) as {media?: MediaAssetItem[]; error?: string};
      if (!res.ok) {
        onError(data.error || 'Could not register external media URL.');
        return;
      }
      const list = Array.isArray(data.media) ? data.media : [];
      setItems(list);
      onMediaUpdated?.(list);
      setExtUrl('');
      setExtTitle('');
      onFeedback('Media URL saved to Media Library database.');
    } finally {
      setAddingExt(false);
    }
  }

  async function handleSaveMeta(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSavingMeta(true);
    onError('');
    try {
      const res = await fetch(`/api/admin/media/${encodeURIComponent(selected.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editTitle.trim(),
          altText: editAlt.trim(),
          folder: editFolder.trim() || 'general',
        }),
      });
      const data = (await res.json()) as {
        mediaItem?: MediaAssetItem;
        media?: MediaAssetItem[];
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Failed to update media details.');
        return;
      }
      const list = Array.isArray(data.media) ? data.media : items;
      setItems(list);
      onMediaUpdated?.(list);
      if (data.mediaItem) setSelected(data.mediaItem);
      onFeedback('Media title & alt text updated.');
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleDelete(item: MediaAssetItem) {
    onError('');
    try {
      const res = await fetch(`/api/admin/media/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {media?: MediaAssetItem[]; error?: string};
      if (!res.ok) {
        onError(data.error || 'Failed to delete media asset.');
        return;
      }
      const list = Array.isArray(data.media) ? data.media : items.filter((m) => m.id !== item.id);
      setItems(list);
      onMediaUpdated?.(list);
      if (selected?.id === item.id) setSelected(null);
      onFeedback(`Removed "${item.title}" from Media Library.`);
    } catch {
      onError('Could not remove media asset.');
    }
  }

  function handleCopyUrl(url: string) {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url);
      onFeedback(`Copied media URL: ${url}`);
    }
  }

  async function handleRestoreFromVault() {
    setRestoringVault(true);
    onError('');
    try {
      const res = await fetch('/api/admin/media/restore-from-vault', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {
        restoredToDisk?: number;
        pulledFromExternalDb?: number;
        totalVaultFiles?: number;
        media?: MediaAssetItem[];
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Could not restore files from Media Vault.');
        return;
      }
      if (Array.isArray(data.media)) {
        setItems(data.media);
        onMediaUpdated?.(data.media);
      }
      await loadMedia();
      onFeedback(
        `Vault synced: ${data.totalVaultFiles || 0} binary file(s) protected in DB, ${data.restoredToDisk || 0} file(s) restored to disk.`,
      );
    } catch {
      onError('Network error while restoring files from Media Vault.');
    } finally {
      setRestoringVault(false);
    }
  }

  async function handleExportMediaZip() {
    setExportingZip(true);
    onError('');
    try {
      const res = await fetch('/api/admin/media/export-zip', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {error?: string};
        onError(data.error || 'Could not export Media Vault archive.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `advitya-media-vault-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onFeedback('Downloaded complete Media Vault (.zip) with all uploaded files.');
    } catch {
      onError('Could not download Media Vault (.zip).');
    } finally {
      setExportingZip(false);
    }
  }

  async function handleImportMediaZip(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportingZip(true);
    onError('');
    try {
      const dataBase64 = await readFileAsDataUrlSafe(file, 80);
      const res = await fetch('/api/admin/media/import-zip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({dataBase64}),
      });
      const data = (await res.json()) as {
        importedFiles?: number;
        totalVaultFiles?: number;
        media?: MediaAssetItem[];
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Failed to restore Media Vault (.zip).');
        return;
      }
      if (Array.isArray(data.media)) {
        setItems(data.media);
        onMediaUpdated?.(data.media);
      }
      await loadMedia();
      onFeedback(
        `Restored ${data.importedFiles || 0} media file(s) from ZIP archive to uploads/ & DB Vault.`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not import Media Vault (.zip).');
    } finally {
      setImportingZip(false);
      e.target.value = '';
    }
  }

  const q = search.trim().toLowerCase();
  const filtered = items.filter((item) => {
    const matchesType = filterType === 'all' || item.mediaType === filterType;
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.filename.toLowerCase().includes(q) ||
      (item.altText || '').toLowerCase().includes(q) ||
      (item.folder || '').toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  const imageCount = items.filter((m) => m.mediaType === 'image').length;
  const videoCount = items.filter((m) => m.mediaType === 'video').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            WordPress-Style Media Library (Images &amp; Videos)
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Central database-backed repository ({imageCount} images · {videoCount} videos) preserved across upgrades. Upload files or link external assets, edit SEO alt text, and insert across Products, Banners &amp; CMS Pages.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md whitespace-nowrap shrink-0 cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>{uploading ? 'Uploading...' : 'Upload Images / Videos'}</span>
          <input
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
            disabled={uploading}
            onChange={(e) => void handleFileUpload(e)}
            className="sr-only"
          />
        </label>
      </div>

      {/* GitHub-Safe Binary Media Vault & Portable Backup (.zip) */}
      <div className="bg-[#FAF7F2] border border-[#DFD1B8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#2E6F40] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#1F1A16]">
              GitHub-Safe Media Vault Active ({vaultInfo?.vaultCount ?? imageCount + videoCount} file(s) stored in DB binary vault)
            </p>
            <p className="text-[11px] text-[#4A3F35] mt-0.5">
              Every uploaded file is mirrored inside SQLite / MySQL / PostgreSQL and auto-restored to{' '}
              <code className="font-mono-tabular bg-white px-1 rounded border border-[#E4D9C8]">
                {vaultInfo?.uploadsDir || './uploads'}
              </code>{' '}
              if a GitHub import overwrites folders. You can also download or restore a portable ZIP archive anytime.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={restoringVault}
            onClick={() => void handleRestoreFromVault()}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] text-[#1F1A16] rounded whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${restoringVault ? 'animate-spin' : ''}`} />
            <span>{restoringVault ? 'Restoring...' : 'Restore from DB Vault'}</span>
          </button>
          <button
            type="button"
            disabled={exportingZip}
            onClick={() => void handleExportMediaZip()}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] text-[#1F1A16] rounded whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingZip ? 'Packing ZIP...' : 'Export Media (.zip)'}</span>
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-[#1F1A16] hover:bg-[#342B24] text-white rounded whitespace-nowrap cursor-pointer">
            <Archive className="w-3.5 h-3.5" />
            <span>{importingZip ? 'Restoring ZIP...' : 'Restore Media (.zip)'}</span>
            <input
              type="file"
              accept=".zip,application/zip"
              disabled={importingZip}
              onChange={(e) => void handleImportMediaZip(e)}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* Register External Image or Video URL */}
      <form
        onSubmit={handleAddExternalUrl}
        className="bg-white border border-[#E4D9C8] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs"
      >
        <div className="md:col-span-5">
          <label className="block font-semibold text-[#4A3F35] mb-1">
            Register External Image or Video URL
          </label>
          <input
            type="url"
            required
            value={extUrl}
            onChange={(e) => setExtUrl(e.target.value)}
            placeholder="https://cdn.example.com/banner.jpg or https://youtu.be/..."
            className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block font-semibold text-[#4A3F35] mb-1">Asset Title</label>
          <input
            type="text"
            value={extTitle}
            onChange={(e) => setExtTitle(e.target.value)}
            placeholder="e.g. Festival Hero Video"
            className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block font-semibold text-[#4A3F35] mb-1">Media Type</label>
          <select
            value={extType}
            onChange={(e) => setExtType(e.target.value as 'image' | 'video')}
            className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          >
            <option value="image">Image</option>
            <option value="video">Video</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={addingExt}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 font-semibold text-white bg-[#1F1A16] hover:bg-[#342B24] rounded whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{addingExt ? 'Adding...' : 'Add to Library'}</span>
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          {([
            ['all', `All Media (${items.length})`],
            ['image', `Images (${imageCount})`],
            ['video', `Videos (${videoCount})`],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterType(key)}
              className={`px-3.5 py-1.5 font-semibold rounded border whitespace-nowrap cursor-pointer ${
                filterType === key
                  ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                  : 'bg-white text-[#4A3F35] border-[#E4D9C8]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#8C7E70] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, alt text, folder..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-white"
          />
        </div>
      </div>

      {/* Main Split View: Media Grid + Metadata Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={selected ? 'lg:col-span-8' : 'lg:col-span-12'}>
          {loading ? (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-10 text-center text-sm text-[#6B5E52]">
              Loading Media Library...
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-10 text-center text-sm text-[#6B5E52]">
              No matching images or videos in Media Library. Upload files or add an external URL above.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {filtered.map((item) => {
                const isActive = selected?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`bg-white border rounded-xl overflow-hidden flex flex-col ${
                      isActive ? 'border-[#7A241D] ring-2 ring-[#7A241D]/20' : 'border-[#E4D9C8]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openInspector(item)}
                      className="w-full aspect-square bg-[#FAF7F2] border-b border-[#F3ECE1] flex items-center justify-center p-2 cursor-pointer overflow-hidden"
                    >
                      {item.mediaType === 'video' ? (
                        <div className="flex flex-col items-center gap-1.5 text-[#7A241D] px-2 text-center">
                          <Film className="w-8 h-8" />
                          <span className="text-[11px] font-semibold line-clamp-2 text-[#1F1A16]">
                            {item.title || item.filename}
                          </span>
                        </div>
                      ) : (
                        <ResilientImage
                          src={item.url}
                          alt={item.altText || item.title}
                          className="store-fit-frame max-w-full max-h-full object-contain"
                        />
                      )}
                    </button>
                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-2 text-xs">
                      <div>
                        <p className="font-semibold text-[#1F1A16] truncate" title={item.title}>
                          {item.title || item.filename}
                        </p>
                        <p className="text-[10px] text-[#6B5E52] uppercase">
                          {item.mediaType} · {item.folder || 'general'}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#F3ECE1]">
                        <button
                          type="button"
                          onClick={() => handleCopyUrl(item.url)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium border border-[#E4D9C8] rounded hover:bg-[#FAF7F2] cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy URL</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
                          title="Delete from Media Library"
                          className="p-1 text-[#7A241D] hover:bg-[#FAF7F2] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {selected && (
          <form
            onSubmit={handleSaveMeta}
            className="lg:col-span-4 bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
              <h2 className="font-display text-lg font-semibold text-[#1F1A16]">
                Attachment Details
              </h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 text-[#6B5E52] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="w-full h-44 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg flex items-center justify-center p-2 overflow-hidden">
              {selected.mediaType === 'video' ? (
                <video
                  src={selected.url}
                  controls
                  className="max-w-full max-h-full rounded"
                />
              ) : (
                <ResilientImage
                  src={selected.url}
                  alt={selected.altText || selected.title}
                  className="store-fit-frame max-w-full max-h-full object-contain"
                />
              )}
            </div>
            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">Title</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">Alt Text (SEO)</label>
              <input
                type="text"
                value={editAlt}
                onChange={(e) => setEditAlt(e.target.value)}
                placeholder="Describe image for search engines & accessibility"
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">Folder / Group</label>
              <input
                type="text"
                value={editFolder}
                onChange={(e) => setEditFolder(e.target.value)}
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#4A3F35] mb-1">File URL</label>
              <div className="flex gap-1.5">
                <input
                  readOnly
                  value={selected.url}
                  className="flex-1 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => handleCopyUrl(selected.url)}
                  className="px-2.5 py-1.5 border border-[#CDBEAA] rounded font-semibold cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={savingMeta}
              className="w-full py-2 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
            >
              {savingMeta ? 'Saving...' : 'Save Attachment Metadata'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

interface MediaPickerModalProps {
  isOpen: boolean;
  token: string;
  mediaFilter?: 'all' | 'image' | 'video';
  initialItems?: MediaAssetItem[];
  onSelect: (item: MediaAssetItem) => void;
  onClose: () => void;
}

export function MediaPickerModal({
  isOpen,
  token,
  mediaFilter = 'all',
  initialItems,
  onSelect,
  onClose,
}: MediaPickerModalProps) {
  const [items, setItems] = useState<MediaAssetItem[]>(initialItems || []);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setErrorMsg('');
    fetch('/api/admin/media', {
      headers: {Authorization: `Bearer ${token}`},
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Load failed'))))
      .then((data: {media?: MediaAssetItem[]}) => {
        if (Array.isArray(data.media)) setItems(data.media);
      })
      .catch(() => setErrorMsg('Could not load saved media library.'))
      .finally(() => setLoading(false));
  }, [isOpen, token]);

  if (!isOpen) return null;

  async function handleQuickUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const isVideo = file.type.startsWith('video/');
      const dataBase64 = await readFileAsDataUrlSafe(file, isVideo ? 20 : 5);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          filename: file.name,
          dataBase64,
          title: file.name.replace(/\.[^.]+$/, ''),
        }),
      });
      const data = (await res.json()) as {
        mediaItem?: MediaAssetItem;
        url?: string;
        mediaType?: 'image' | 'video';
        error?: string;
      };
      if (!res.ok || !data.url) {
        setErrorMsg(data.error || 'Upload failed.');
        return;
      }
      const created: MediaAssetItem = data.mediaItem || {
        id: `med-${Date.now()}`,
        url: data.url,
        filename: file.name,
        title: file.name,
        mediaType: data.mediaType || (isVideo ? 'video' : 'image'),
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [created, ...prev]);
      onSelect(created);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to upload file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  const q = search.trim().toLowerCase();
  const visible = items.filter((item) => {
    const matchesFilter = mediaFilter === 'all' || item.mediaType === mediaFilter;
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.filename.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="bg-white border border-[#E4D9C8] rounded-xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4D9C8] flex flex-wrap items-center justify-between gap-3 bg-[#FAF7F2]">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#7A241D]" />
            <h3 className="font-display text-lg font-semibold text-[#1F1A16]">
              Select from Media Library
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#7A241D] rounded whitespace-nowrap cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload New'}</span>
              <input
                type="file"
                accept={
                  mediaFilter === 'video'
                    ? 'video/mp4,video/webm'
                    : mediaFilter === 'image'
                      ? 'image/png,image/jpeg,image/webp'
                      : 'image/png,image/jpeg,image/webp,video/mp4,video/webm'
                }
                disabled={uploading}
                onChange={(e) => void handleQuickUpload(e)}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#6B5E52] hover:text-[#1F1A16] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-b border-[#F3ECE1] flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8C7E70] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search uploaded images & videos..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <span className="text-xs text-[#6B5E52] shrink-0">{visible.length} assets</span>
        </div>

        {errorMsg && (
          <div className="mx-5 mt-3 p-2.5 text-xs bg-[#FDECEC] border border-[#F5B7B1] text-[#7A241D] rounded">
            {errorMsg}
          </div>
        )}

        <div className="p-5 overflow-y-auto flex-1">
          {loading ? (
            <p className="text-center py-10 text-xs text-[#6B5E52]">Loading Media Library...</p>
          ) : visible.length === 0 ? (
            <p className="text-center py-10 text-xs text-[#6B5E52]">
              No matching assets found. Use &ldquo;Upload New&rdquo; above to upload one right now.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {visible.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="group text-left border border-[#E4D9C8] hover:border-[#7A241D] rounded-lg overflow-hidden bg-white flex flex-col cursor-pointer"
                >
                  <div className="w-full aspect-square bg-[#FAF7F2] flex items-center justify-center p-2 overflow-hidden">
                    {item.mediaType === 'video' ? (
                      <div className="flex flex-col items-center gap-1 text-[#7A241D]">
                        <Film className="w-7 h-7" />
                        <span className="text-[10px] font-semibold">VIDEO</span>
                      </div>
                    ) : (
                      <ResilientImage
                        src={item.url}
                        alt={item.altText || item.title}
                        className="store-fit-frame max-w-full max-h-full object-contain"
                      />
                    )}
                  </div>
                  <div className="p-2 border-t border-[#F3ECE1] flex items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-[#1F1A16] truncate">
                      {item.title || item.filename}
                    </span>
                    <Check className="w-3.5 h-3.5 text-[#7A241D] opacity-0 group-hover:opacity-100 shrink-0" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
