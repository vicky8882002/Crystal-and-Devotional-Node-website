import {
  Archive,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  List as ListIcon,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {type ChangeEvent, type FormEvent, useCallback, useEffect, useRef, useState} from 'react';
import type {ImageMotionConfig, Media360Mode} from '../../lib/imageMotion';
import type {MediaAssetItem, MediaTrashItem} from '../../lib/storeTypes';
import {readFileAsDataUrlSafe} from '../../lib/safeFileRead';
import {ResilientImage} from '../ResilientImage';
import {SmartMotionMedia} from '../SmartMotionMedia';
import {PortalModal} from '../PortalModal';
import {ImageMotionControl} from './ImageMotionControl';

type MediaFilterType = 'all' | 'image' | 'gif' | 'video' | 'document';
type MediaViewMode = 'grid' | 'list';

interface DuplicateGroupItem extends MediaAssetItem {
  inUse: boolean;
  isPrimary: boolean;
}

interface DuplicateGroup {
  groupKey: string;
  reason: 'identical_content' | 'same_url' | 'same_filename_size';
  primaryId: string;
  primaryUrl: string;
  duplicateIds: string[];
  reclaimableBytes: number;
  items: DuplicateGroupItem[];
}

function getFileExtension(item: Pick<MediaAssetItem, 'fileExt' | 'filename' | 'url' | 'mimeType'>): string {
  if (item.fileExt) return item.fileExt.toLowerCase();
  const raw = (item.filename || item.url || '').split('?')[0].split('#')[0];
  const m = /\.([a-z0-9]+)$/i.exec(raw);
  if (m) return m[1].toLowerCase();
  if (item.mimeType?.includes('gif')) return 'gif';
  if (item.mimeType?.includes('png')) return 'png';
  if (item.mimeType?.includes('webp')) return 'webp';
  if (item.mimeType?.includes('svg')) return 'svg';
  if (item.mimeType?.includes('jpeg')) return 'jpg';
  if (item.mimeType?.includes('mp4')) return 'mp4';
  if (item.mimeType?.includes('webm')) return 'webm';
  if (item.mimeType?.includes('pdf')) return 'pdf';
  return '';
}

function isGifAsset(item: MediaAssetItem): boolean {
  const ext = getFileExtension(item);
  return ext === 'gif' || (item.mimeType || '').toLowerCase().includes('gif');
}

function formatBytesCompact(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function MediaThumbnail({
  item,
  compact = false,
}: {
  item: MediaAssetItem;
  compact?: boolean;
}) {
  const ext = getFileExtension(item).toUpperCase();
  const isGif = isGifAsset(item);

  if (item.mediaType === 'video') {
    if (compact) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#F4ECE0] text-[#7A241D]">
          <Film className="w-5 h-5" />
          <span className="text-[9px] font-bold uppercase mt-0.5">{ext || 'VID'}</span>
        </div>
      );
    }
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#1F1A16] text-white overflow-hidden">
        <video
          src={item.url}
          muted
          playsInline
          preload="metadata"
          className="w-full h-full object-contain opacity-85"
        />
        <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[10px] font-bold rounded bg-black/75 text-white uppercase">
          {ext || 'VIDEO'}
        </span>
      </div>
    );
  }

  if (item.mediaType === 'document') {
    const isSpreadsheet = ext === 'XLS' || ext === 'XLSX' || ext === 'CSV';
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-1 ${
          isSpreadsheet ? 'bg-[#EDF7F0] text-[#2E6F40]' : 'bg-[#F5EFE6] text-[#7A241D]'
        } px-2 text-center`}
      >
        {isSpreadsheet ? (
          <FileSpreadsheet className={compact ? 'w-5 h-5' : 'w-9 h-9'} />
        ) : (
          <FileText className={compact ? 'w-5 h-5' : 'w-9 h-9'} />
        )}
        <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-white/80 border border-black/10">
          {ext || 'DOC'}
        </span>
        {!compact && (
          <span className="text-[11px] font-medium text-[#1F1A16] line-clamp-2">
            {item.title || item.filename}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#FAF7F2]">
      <ResilientImage
        src={item.url}
        alt={item.altText || item.title}
        loading="lazy"
        className="store-fit-frame max-w-full max-h-full object-contain"
      />
      {!compact && (isGif || ext) && (
        <span
          className={`absolute top-2 right-2 px-1.5 py-0.5 text-[9px] font-bold uppercase rounded shadow-sm ${
            isGif ? 'bg-[#7A241D] text-white' : 'bg-white/90 text-[#4A3F35] border border-[#E4D9C8]'
          }`}
        >
          {ext || 'IMG'}
        </span>
      )}
    </div>
  );
}

function formatDeletedDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TrashThumbnail({item, token}: {item: MediaTrashItem; token: string}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    if (item.mediaType === 'document') return;

    fetch(`/api/admin/media/trash/${encodeURIComponent(item.id)}/preview`, {
      headers: {Authorization: `Bearer ${token}`},
      credentials: 'include',
    })
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('preview failed'))))
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
        setFailed(false);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [item.id, item.mediaType, token]);

  const ext = (item.fileExt || item.originalFilename.split('.').pop() || '').toUpperCase();

  if (item.mediaType === 'document') {
    const isSpreadsheet = ext === 'XLS' || ext === 'XLSX' || ext === 'CSV';
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-1 ${
          isSpreadsheet ? 'bg-[#EDF7F0] text-[#2E6F40]' : 'bg-[#F5EFE6] text-[#7A241D]'
        } px-2 text-center`}
      >
        {isSpreadsheet ? <FileSpreadsheet className="w-8 h-8" /> : <FileText className="w-8 h-8" />}
        <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-white/80 border border-black/10">
          {ext || 'DOC'}
        </span>
      </div>
    );
  }

  if (item.mediaType === 'video') {
    if (!blobUrl || failed) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#1F1A16] text-white/80 gap-1">
          <Film className="w-7 h-7" />
          <span className="text-[10px] font-bold uppercase">{ext || 'VID'}</span>
        </div>
      );
    }
    return (
      <video
        src={blobUrl}
        muted
        playsInline
        preload="metadata"
        className="w-full h-full object-contain bg-[#1F1A16]"
      />
    );
  }

  if (failed || !blobUrl) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#FAF7F2] text-[#8C7E70] gap-1">
        <ImageIcon className="w-7 h-7" />
        <span className="text-[10px] font-semibold uppercase">{failed ? 'No preview' : 'Loading...'}</span>
      </div>
    );
  }

  return (
    <img
      src={blobUrl}
      alt={item.originalFilename}
      className="max-w-full max-h-full object-contain"
    />
  );
}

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
  const [scanningStore, setScanningStore] = useState(false);

  const [viewMode, setViewMode] = useState<MediaViewMode>(() => {
    try {
      const saved = localStorage.getItem('advitya_media_view_mode');
      return saved === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  const [filterType, setFilterType] = useState<MediaFilterType>(() => {
    try {
      const saved = localStorage.getItem('advitya_media_filter');
      if (
        saved === 'all' ||
        saved === 'image' ||
        saved === 'gif' ||
        saved === 'video' ||
        saved === 'document'
      ) {
        return saved;
      }
      return 'all';
    } catch {
      return 'all';
    }
  });

  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<MediaAssetItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAlt, setEditAlt] = useState('');
  const [editFolder, setEditFolder] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [converting360, setConverting360] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  const [dupPanelOpen, setDupPanelOpen] = useState(false);
  const [dupLoading, setDupLoading] = useState(false);
  const [dupGroups, setDupGroups] = useState<DuplicateGroup[]>([]);
  const [dupTotalCount, setDupTotalCount] = useState(0);
  const [dupReclaimableBytes, setDupReclaimableBytes] = useState(0);
  const [dupSelectedIds, setDupSelectedIds] = useState<string[]>([]);
  const [cleaningDups, setCleaningDups] = useState(false);

  const [extUrl, setExtUrl] = useState('');
  const [extTitle, setExtTitle] = useState('');
  const [extType, setExtType] = useState<'image' | 'video' | 'document'>('image');
  const [addingExt, setAddingExt] = useState(false);

  const [vaultInfo, setVaultInfo] = useState<{
    vaultCount: number;
    uploadsDir: string;
    uploadsIsInsideRepo: boolean;
  } | null>(null);
  const [restoringVault, setRestoringVault] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [importingZip, setImportingZip] = useState(false);

  const [activeSection, setActiveSection] = useState<'library' | 'trash'>('library');
  const [trashItems, setTrashItems] = useState<MediaTrashItem[]>([]);
  const [trashLoading, setTrashLoading] = useState(false);
  const [trashBusyId, setTrashBusyId] = useState('');
  const [trashConflictId, setTrashConflictId] = useState('');
  const [confirmDeleteTrashId, setConfirmDeleteTrashId] = useState('');
  const [confirmEmptyTrash, setConfirmEmptyTrash] = useState(false);
  const [emptyingTrash, setEmptyingTrash] = useState(false);

  // Refs keep callbacks stable so loadMedia never causes an infinite reload loop
  const onMediaUpdatedRef = useRef(onMediaUpdated);
  onMediaUpdatedRef.current = onMediaUpdated;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const onFeedbackRef = useRef(onFeedback);
  onFeedbackRef.current = onFeedback;

  useEffect(() => {
    try {
      localStorage.setItem('advitya_media_view_mode', viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem('advitya_media_filter', filterType);
    } catch {
      // ignore storage errors
    }
  }, [filterType]);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/media', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (res.ok) {
        const data = (await res.json()) as {
          media?: MediaAssetItem[];
          trash?: MediaTrashItem[];
          vaultCount?: number;
          uploadsDir?: string;
          uploadsIsInsideRepo?: boolean;
        };
        const list = Array.isArray(data.media) ? data.media : [];
        setItems(list);
        if (Array.isArray(data.trash)) {
          setTrashItems(data.trash);
        }
        if (typeof data.vaultCount === 'number' || data.uploadsDir) {
          setVaultInfo({
            vaultCount: Number(data.vaultCount || 0),
            uploadsDir: data.uploadsDir || './uploads',
            uploadsIsInsideRepo: Boolean(data.uploadsIsInsideRepo),
          });
        }
        onMediaUpdatedRef.current?.(list);
      } else {
        onErrorRef.current('Could not load Media Library from server.');
      }
    } catch {
      onErrorRef.current('Could not load Media Library from server.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  const loadTrash = useCallback(async () => {
    setTrashLoading(true);
    try {
      const res = await fetch('/api/admin/media/trash', {
        headers: {Authorization: `Bearer ${token}`},
        credentials: 'include',
      });
      if (res.ok) {
        const data = (await res.json()) as {trash?: MediaTrashItem[]; vaultCount?: number};
        setTrashItems(Array.isArray(data.trash) ? data.trash : []);
        if (typeof data.vaultCount === 'number') {
          setVaultInfo((prev) =>
            prev
              ? {...prev, vaultCount: data.vaultCount!}
              : {vaultCount: data.vaultCount!, uploadsDir: './uploads', uploadsIsInsideRepo: true},
          );
        }
      }
    } catch {
      // keep existing trash state
    } finally {
      setTrashLoading(false);
    }
  }, [token]);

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
    onErrorRef.current('');
    let uploadedCount = 0;
    try {
      for (const file of files) {
        const lower = file.name.toLowerCase();
        const isVideo = file.type.startsWith('video/') || /\.(mp4|webm)$/.test(lower);
        const isDoc =
          /\.(pdf|doc|docx|xls|xlsx|csv|txt)$/.test(lower) ||
          file.type.includes('pdf') ||
          file.type.includes('word') ||
          file.type.includes('excel') ||
          file.type.includes('spreadsheet') ||
          file.type.startsWith('text/');
        const maxMb = isVideo || isDoc ? 20 : 10;
        const dataBase64 = await readFileAsDataUrlSafe(file, maxMb);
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
            folder: isVideo ? 'videos' : isDoc ? 'documents' : 'uploads',
          }),
        });
        const data = (await res.json()) as {mediaItem?: MediaAssetItem; error?: string};
        if (!res.ok) {
          throw new Error(data.error || `Upload failed for ${file.name}.`);
        }
        uploadedCount += 1;
      }
      await loadMedia();
      onFeedbackRef.current(`Uploaded ${uploadedCount} file(s) to Media Library & database vault.`);
    } catch (err) {
      onErrorRef.current(err instanceof Error ? err.message : 'Media upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleScanStoreAssets() {
    setScanningStore(true);
    onErrorRef.current('');
    try {
      const res = await fetch('/api/admin/media/sync-store', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {
        addedCount?: number;
        media?: MediaAssetItem[];
        error?: string;
      };
      if (!res.ok) {
        onErrorRef.current(data.error || 'Could not scan store assets.');
        return;
      }
      if (Array.isArray(data.media)) {
        setItems(data.media);
        onMediaUpdatedRef.current?.(data.media);
      }
      await loadMedia();
      onFeedbackRef.current(
        `Scanned store & uploads: ${data.addedCount || 0} new asset(s) added to Media Library.`,
      );
    } catch {
      onErrorRef.current('Network error while scanning store media.');
    } finally {
      setScanningStore(false);
    }
  }

  async function handleAddExternalUrl(e: FormEvent) {
    e.preventDefault();
    if (!extUrl.trim()) return;
    setAddingExt(true);
    onErrorRef.current('');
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
        onErrorRef.current(data.error || 'Could not register external media URL.');
        return;
      }
      const list = Array.isArray(data.media) ? data.media : [];
      setItems(list);
      onMediaUpdatedRef.current?.(list);
      setExtUrl('');
      setExtTitle('');
      onFeedbackRef.current('Media URL saved to Media Library database.');
    } finally {
      setAddingExt(false);
    }
  }

  async function handleSaveMeta(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSavingMeta(true);
    onErrorRef.current('');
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
        onErrorRef.current(data.error || 'Failed to update media details.');
        return;
      }
      const list = Array.isArray(data.media) ? data.media : items;
      setItems(list);
      onMediaUpdatedRef.current?.(list);
      if (data.mediaItem) setSelected(data.mediaItem);
      onFeedbackRef.current('Media title & alt text updated.');
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleConvert360(mode: Media360Mode) {
    if (!selected || converting360) return;
    setConverting360(true);
    onErrorRef.current('');
    try {
      const res = await fetch(`/api/admin/media/${encodeURIComponent(selected.id)}/convert-360`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode,
          autoRotateDirection: selected.imageMotion?.autoRotateDirection || 'left-to-right',
        }),
      });
      const data = (await res.json()) as {
        mediaItem?: MediaAssetItem;
        media?: MediaAssetItem[];
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.mediaItem) {
        onErrorRef.current(data.error || 'Could not convert image to 360°.');
        return;
      }
      const list = Array.isArray(data.media) ? data.media : items;
      setItems(list);
      onMediaUpdatedRef.current?.(list);
      setSelected(data.mediaItem);
      onFeedbackRef.current(data.message || 'Image converted to seamless 360° panorama.');
    } finally {
      setConverting360(false);
    }
  }

  async function handleRestoreNormal() {
    if (!selected || converting360) return;
    setConverting360(true);
    onErrorRef.current('');
    try {
      const res = await fetch(`/api/admin/media/${encodeURIComponent(selected.id)}/restore-normal`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {
        mediaItem?: MediaAssetItem;
        media?: MediaAssetItem[];
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.mediaItem) {
        onErrorRef.current(data.error || 'Could not restore original image.');
        return;
      }
      const list = Array.isArray(data.media) ? data.media : items;
      setItems(list);
      onMediaUpdatedRef.current?.(list);
      setSelected(data.mediaItem);
      onFeedbackRef.current(data.message || 'Restored to original standard image.');
    } finally {
      setConverting360(false);
    }
  }

  async function handleUpdateMediaMotion(nextMotion: ImageMotionConfig) {
    if (!selected) return;
    const optimistic: MediaAssetItem = {
      ...selected,
      is360: Boolean(nextMotion.is360),
      imageMotion: nextMotion,
    };
    setSelected(optimistic);
    const res = await fetch(`/api/admin/media/${encodeURIComponent(selected.id)}/motion`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(nextMotion),
    });
    if (res.ok) {
      const data = (await res.json()) as {mediaItem?: MediaAssetItem; media?: MediaAssetItem[]};
      if (Array.isArray(data.media)) {
        setItems(data.media);
        onMediaUpdatedRef.current?.(data.media);
      }
      if (data.mediaItem) setSelected(data.mediaItem);
    }
  }

  async function handleDelete(item: MediaAssetItem) {
    if (deletingId) return;
    setDeletingId(item.id);
    onErrorRef.current('');
    try {
      const res = await fetch(`/api/admin/media/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {
        media?: MediaAssetItem[];
        trash?: MediaTrashItem[];
        movedToTrash?: boolean;
        trashItem?: MediaTrashItem | null;
        vaultCount?: number;
        message?: string;
        errors?: string[];
        error?: string;
      };
      if (!res.ok) {
        onErrorRef.current(data.error || 'Failed to delete media asset.');
        return;
      }
      const list = Array.isArray(data.media) ? data.media : items.filter((m) => m.id !== item.id);
      setItems(list);
      onMediaUpdatedRef.current?.(list);
      if (Array.isArray(data.trash)) {
        setTrashItems(data.trash);
      }
      if (typeof data.vaultCount === 'number') {
        setVaultInfo((prev) =>
          prev ? {...prev, vaultCount: data.vaultCount!} : {vaultCount: data.vaultCount!, uploadsDir: '', uploadsIsInsideRepo: true},
        );
      }
      setSelectedIds((prev) => prev.filter((id) => list.some((m) => m.id === id)));
      if (selected && !list.some((m) => m.id === selected.id)) setSelected(null);
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        onErrorRef.current(data.errors.join(' | '));
      }
      onFeedbackRef.current(
        data.message ||
          (data.trashItem
            ? `Moved "${item.filename}" to Trash as "${data.trashItem.trashFilename}".`
            : `Removed "${item.title || item.filename}" from Media Library.`),
      );
    } catch {
      onErrorRef.current('Could not remove media asset.');
    } finally {
      setDeletingId('');
    }
  }

  async function handleRestoreTrash(item: MediaTrashItem, overwrite = false) {
    if (trashBusyId) return;
    setTrashBusyId(item.id);
    onErrorRef.current('');
    try {
      const res = await fetch(`/api/admin/media/trash/${encodeURIComponent(item.id)}/restore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({overwrite}),
      });
      const data = (await res.json()) as {
        media?: MediaAssetItem[];
        trash?: MediaTrashItem[];
        conflict?: boolean;
        vaultCount?: number;
        message?: string;
        error?: string;
      };
      if (res.status === 409 && data.conflict) {
        setTrashConflictId(item.id);
        onErrorRef.current(
          data.error ||
            `A file named "${item.originalFilename}" already exists. Click "Replace Existing" to overwrite it.`,
        );
        return;
      }
      if (!res.ok) {
        onErrorRef.current(data.error || 'Could not restore file from Trash.');
        return;
      }
      setTrashConflictId('');
      if (Array.isArray(data.media)) {
        setItems(data.media);
        onMediaUpdatedRef.current?.(data.media);
      }
      if (Array.isArray(data.trash)) setTrashItems(data.trash);
      if (typeof data.vaultCount === 'number') {
        setVaultInfo((prev) =>
          prev ? {...prev, vaultCount: data.vaultCount!} : {vaultCount: data.vaultCount!, uploadsDir: '', uploadsIsInsideRepo: true},
        );
      }
      onFeedbackRef.current(
        data.message || `Restored "${item.originalFilename}" with its original filename.`,
      );
    } catch {
      onErrorRef.current('Network error while restoring file from Trash.');
    } finally {
      setTrashBusyId('');
    }
  }

  async function handleDeleteTrashForever(item: MediaTrashItem) {
    if (trashBusyId) return;
    setTrashBusyId(item.id);
    onErrorRef.current('');
    try {
      const res = await fetch(`/api/admin/media/trash/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${token}`},
        credentials: 'include',
      });
      const data = (await res.json()) as {
        trash?: MediaTrashItem[];
        vaultCount?: number;
        errors?: string[];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        onErrorRef.current(data.error || 'Could not permanently delete trashed file.');
        return;
      }
      setConfirmDeleteTrashId('');
      setTrashConflictId((prev) => (prev === item.id ? '' : prev));
      if (Array.isArray(data.trash)) setTrashItems(data.trash);
      if (typeof data.vaultCount === 'number') {
        setVaultInfo((prev) =>
          prev ? {...prev, vaultCount: data.vaultCount!} : {vaultCount: data.vaultCount!, uploadsDir: '', uploadsIsInsideRepo: true},
        );
      }
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        onErrorRef.current(data.errors.join(' | '));
      }
      onFeedbackRef.current(
        data.message || `Permanently deleted "${item.trashFilename}" with zero trace.`,
      );
    } catch {
      onErrorRef.current('Network error while permanently deleting file.');
    } finally {
      setTrashBusyId('');
    }
  }

  async function handleEmptyTrash() {
    if (emptyingTrash) return;
    setEmptyingTrash(true);
    onErrorRef.current('');
    try {
      const res = await fetch('/api/admin/media/trash/empty', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
        credentials: 'include',
      });
      const data = (await res.json()) as {
        trash?: MediaTrashItem[];
        deletedCount?: number;
        vaultCount?: number;
        errors?: string[];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        onErrorRef.current(data.error || 'Could not empty Trash.');
        return;
      }
      setConfirmEmptyTrash(false);
      setConfirmDeleteTrashId('');
      setTrashConflictId('');
      setTrashItems(Array.isArray(data.trash) ? data.trash : []);
      if (typeof data.vaultCount === 'number') {
        setVaultInfo((prev) =>
          prev ? {...prev, vaultCount: data.vaultCount!} : {vaultCount: data.vaultCount!, uploadsDir: '', uploadsIsInsideRepo: true},
        );
      }
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        onErrorRef.current(data.errors.join(' | '));
      }
      onFeedbackRef.current(
        data.message || 'Trash emptied — all deleted files purged with zero trace.',
      );
    } catch {
      onErrorRef.current('Network error while emptying Trash.');
    } finally {
      setEmptyingTrash(false);
    }
  }

  async function handleReplaceMedia(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selected) return;
    setReplacing(true);
    onErrorRef.current('');
    try {
      const lower = file.name.toLowerCase();
      const isVideo = file.type.startsWith('video/') || /\.(mp4|webm)$/.test(lower);
      const isDoc =
        /\.(pdf|doc|docx|xls|xlsx|csv|txt)$/.test(lower) ||
        file.type.includes('pdf') ||
        file.type.includes('word') ||
        file.type.includes('excel') ||
        file.type.includes('spreadsheet') ||
        file.type.startsWith('text/');
      const maxMb = isVideo || isDoc ? 20 : 10;
      const dataBase64 = await readFileAsDataUrlSafe(file, maxMb);
      const res = await fetch(`/api/admin/media/${encodeURIComponent(selected.id)}/replace`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          filename: file.name,
          dataBase64,
          title: editTitle.trim() || selected.title,
          altText: editAlt.trim(),
        }),
      });
      const data = (await res.json()) as {
        mediaItem?: MediaAssetItem;
        media?: MediaAssetItem[];
        error?: string;
      };
      if (!res.ok) {
        onErrorRef.current(data.error || 'Failed to replace media file.');
        return;
      }
      const list = Array.isArray(data.media) ? data.media : items;
      setItems(list);
      onMediaUpdatedRef.current?.(list);
      if (data.mediaItem) {
        setSelected(data.mediaItem);
        setEditTitle(data.mediaItem.title || '');
        setEditAlt(data.mediaItem.altText || '');
      }
      onFeedbackRef.current(
        `Replaced "${selected.title || selected.filename}". Old file deleted from server, cache cleared, and all store references updated.`,
      );
    } catch (err) {
      onErrorRef.current(err instanceof Error ? err.message : 'Failed to replace media file.');
    } finally {
      setReplacing(false);
      e.target.value = '';
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    setBulkDeleting(true);
    onErrorRef.current('');
    try {
      const res = await fetch('/api/admin/media/bulk-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ids: selectedIds, purgeFiles: true}),
      });
      const data = (await res.json()) as {
        deletedCount?: number;
        movedToTrashCount?: number;
        purgedFilesCount?: number;
        diskFilesDeleted?: number;
        cacheFilesDeleted?: number;
        vaultCount?: number;
        trash?: MediaTrashItem[];
        errors?: string[];
        media?: MediaAssetItem[];
        error?: string;
      };
      if (!res.ok) {
        onErrorRef.current(data.error || 'Bulk delete failed.');
        return;
      }
      const list = Array.isArray(data.media)
        ? data.media
        : items.filter((m) => !selectedIds.includes(m.id));
      setItems(list);
      onMediaUpdatedRef.current?.(list);
      if (Array.isArray(data.trash)) {
        setTrashItems(data.trash);
      }
      if (typeof data.vaultCount === 'number') {
        setVaultInfo((prev) =>
          prev ? {...prev, vaultCount: data.vaultCount!} : {vaultCount: data.vaultCount!, uploadsDir: '', uploadsIsInsideRepo: true},
        );
      }
      if (selected && !list.some((m) => m.id === selected.id)) setSelected(null);
      setSelectedIds([]);
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        onErrorRef.current(data.errors.join(' | '));
      }
      onFeedbackRef.current(
        `Moved ${data.movedToTrashCount || data.deletedCount || 0} item(s) to Trash and removed active server copies (${data.diskFilesDeleted || 0} disk copy, ${data.cacheFilesDeleted || 0} cached variant(s)).`,
      );
      if (dupPanelOpen) {
        void loadDuplicates();
      }
    } catch {
      onErrorRef.current('Network error during bulk delete.');
    } finally {
      setBulkDeleting(false);
    }
  }

  const loadDuplicates = useCallback(async () => {
    setDupLoading(true);
    onErrorRef.current('');
    try {
      const res = await fetch('/api/admin/media/duplicates', {
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {
        groups?: DuplicateGroup[];
        totalDuplicateCount?: number;
        reclaimableBytes?: number;
        error?: string;
      };
      if (!res.ok) {
        onErrorRef.current(data.error || 'Could not scan for duplicate media.');
        return;
      }
      const groups = Array.isArray(data.groups) ? data.groups : [];
      setDupGroups(groups);
      setDupTotalCount(Number(data.totalDuplicateCount || 0));
      setDupReclaimableBytes(Number(data.reclaimableBytes || 0));
      setDupSelectedIds(groups.flatMap((g) => g.duplicateIds));
    } catch {
      onErrorRef.current('Network error while scanning for duplicate images/files.');
    } finally {
      setDupLoading(false);
    }
  }, [token]);

  async function handleOpenDuplicates() {
    setDupPanelOpen(true);
    await loadDuplicates();
  }

  async function handleDeleteSelectedDuplicates() {
    if (dupSelectedIds.length === 0) return;
    setCleaningDups(true);
    onErrorRef.current('');
    try {
      const remapToUrlById: Record<string, string> = {};
      for (const group of dupGroups) {
        for (const item of group.items) {
          if (dupSelectedIds.includes(item.id) && group.primaryUrl && item.url !== group.primaryUrl) {
            remapToUrlById[item.id] = group.primaryUrl;
          }
        }
      }
      const res = await fetch('/api/admin/media/bulk-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ids: dupSelectedIds,
          purgeFiles: true,
          remapToUrlById,
        }),
      });
      const data = (await res.json()) as {
        deletedCount?: number;
        movedToTrashCount?: number;
        purgedFilesCount?: number;
        trash?: MediaTrashItem[];
        media?: MediaAssetItem[];
        error?: string;
      };
      if (!res.ok) {
        onErrorRef.current(data.error || 'Duplicate cleanup failed.');
        return;
      }
      if (Array.isArray(data.media)) {
        setItems(data.media);
        onMediaUpdatedRef.current?.(data.media);
      }
      if (Array.isArray(data.trash)) setTrashItems(data.trash);
      if (selected && dupSelectedIds.includes(selected.id)) setSelected(null);
      setSelectedIds((prev) => prev.filter((id) => !dupSelectedIds.includes(id)));
      onFeedbackRef.current(
        `Cleaned ${data.deletedCount || 0} duplicate media entry(ies), moved ${data.movedToTrashCount || data.purgedFilesCount || 0} duplicate file(s) to Trash, and preserved all store links.`,
      );
      await loadDuplicates();
    } catch {
      onErrorRef.current('Network error while deleting duplicates.');
    } finally {
      setCleaningDups(false);
    }
  }

  function handleCopyUrl(url: string) {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url);
      onFeedbackRef.current(`Copied media URL: ${url}`);
    }
  }

  async function handleRestoreFromVault() {
    setRestoringVault(true);
    onErrorRef.current('');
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
        onErrorRef.current(data.error || 'Could not restore files from Media Vault.');
        return;
      }
      if (Array.isArray(data.media)) {
        setItems(data.media);
        onMediaUpdatedRef.current?.(data.media);
      }
      await loadMedia();
      onFeedbackRef.current(
        `Vault synced: ${data.totalVaultFiles || 0} binary file(s) protected in DB, ${data.restoredToDisk || 0} file(s) restored to disk.`,
      );
    } catch {
      onErrorRef.current('Network error while restoring files from Media Vault.');
    } finally {
      setRestoringVault(false);
    }
  }

  async function handleExportMediaZip() {
    setExportingZip(true);
    onErrorRef.current('');
    try {
      const res = await fetch('/api/admin/media/export-zip', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {error?: string};
        onErrorRef.current(data.error || 'Could not export Media Vault archive.');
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
      onFeedbackRef.current('Downloaded complete Media Vault (.zip) with all uploaded files.');
    } catch {
      onErrorRef.current('Could not download Media Vault (.zip).');
    } finally {
      setExportingZip(false);
    }
  }

  async function handleImportMediaZip(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportingZip(true);
    onErrorRef.current('');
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
        onErrorRef.current(data.error || 'Failed to restore Media Vault (.zip).');
        return;
      }
      if (Array.isArray(data.media)) {
        setItems(data.media);
        onMediaUpdatedRef.current?.(data.media);
      }
      await loadMedia();
      onFeedbackRef.current(
        `Restored ${data.importedFiles || 0} media file(s) from ZIP archive to uploads/ & DB Vault.`,
      );
    } catch (err) {
      onErrorRef.current(err instanceof Error ? err.message : 'Could not import Media Vault (.zip).');
    } finally {
      setImportingZip(false);
      e.target.value = '';
    }
  }

  const q = search.trim().toLowerCase();
  const filtered = items.filter((item) => {
    const isGif = isGifAsset(item);
    const matchesType =
      filterType === 'all'
        ? true
        : filterType === 'gif'
          ? isGif
          : filterType === 'image'
            ? item.mediaType === 'image'
            : item.mediaType === filterType;
    const ext = getFileExtension(item);
    const matchesSearch =
      !q ||
      (item.title || '').toLowerCase().includes(q) ||
      (item.filename || '').toLowerCase().includes(q) ||
      (item.altText || '').toLowerCase().includes(q) ||
      (item.folder || '').toLowerCase().includes(q) ||
      ext.includes(q);
    return matchesType && matchesSearch;
  });

  const imageCount = items.filter((m) => m.mediaType === 'image').length;
  const gifCount = items.filter((m) => isGifAsset(m)).length;
  const videoCount = items.filter((m) => m.mediaType === 'video').length;
  const docCount = items.filter((m) => m.mediaType === 'document').length;

  const visibleIds = filtered.map((m) => m.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  function toggleSelectId(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSelectAllVisible() {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Media Library (Images, GIF, Video &amp; Docs)
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Central database-backed repository ({imageCount} images · {gifCount} GIFs · {videoCount}{' '}
            videos · {docCount} documents) with Grid &amp; List views, Bulk Delete, and Duplicate
            Finder.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={scanningStore}
            onClick={() => void handleScanStoreAssets()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#1F1A16] bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded-md whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${scanningStore ? 'animate-spin' : ''}`} />
            <span>{scanningStore ? 'Scanning...' : 'Scan Store Media'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleOpenDuplicates()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#7A241D] bg-[#FAF7F2] border border-[#DFC99B] hover:border-[#7A241D] rounded-md whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Find Duplicates</span>
          </button>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md whitespace-nowrap shrink-0 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Media / Docs'}</span>
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,video/mp4,video/webm,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
              disabled={uploading}
              onChange={(e) => void handleFileUpload(e)}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* Active Library vs Trash Folder Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4D9C8] pb-3">
        <div className="inline-flex rounded-lg border border-[#CDBEAA] bg-white overflow-hidden text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveSection('library')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 cursor-pointer ${
              activeSection === 'library'
                ? 'bg-[#1F1A16] text-white'
                : 'text-[#4A3F35] hover:bg-[#FAF7F2]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Active Library ({items.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveSection('trash');
              setSelected(null);
              void loadTrash();
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 border-l border-[#CDBEAA] cursor-pointer ${
              activeSection === 'trash'
                ? 'bg-[#7A241D] text-white'
                : 'text-[#4A3F35] hover:bg-[#FAF7F2]'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Trash ({trashItems.length})</span>
          </button>
        </div>
        {activeSection === 'trash' && trashItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {confirmEmptyTrash ? (
              <>
                <span className="text-[#7A241D] font-semibold">
                  Permanently delete all {trashItems.length} file(s)? No trace will remain.
                </span>
                <button
                  type="button"
                  disabled={emptyingTrash}
                  onClick={() => void handleEmptyTrash()}
                  className="px-3 py-1.5 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer disabled:opacity-60"
                >
                  {emptyingTrash ? 'Deleting All...' : 'Yes, Delete All Forever'}
                </button>
                <button
                  type="button"
                  disabled={emptyingTrash}
                  onClick={() => setConfirmEmptyTrash(false)}
                  className="px-3 py-1.5 font-semibold text-[#4A3F35] border border-[#CDBEAA] bg-white rounded cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmEmptyTrash(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Empty Trash ({trashItems.length})</span>
              </button>
            )}
          </div>
        )}
      </div>

      {activeSection === 'trash' ? (
        <div className="space-y-4">
          <div className="bg-[#FFF8F6] border border-[#F5B7B1] rounded-xl p-4 text-xs text-[#4A3F35] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-[#7A241D]">
                Private Trash Folder (Non-Public)
              </p>
              <p className="mt-0.5 text-[11px]">
                Deleted files are removed completely from active uploads, media vault, cache, and database, then moved here with{' '}
                <code className="font-mono-tabular bg-white px-1 rounded border border-[#E4D9C8]">-trash</code>{' '}
                (or <code className="font-mono-tabular bg-white px-1 rounded border border-[#E4D9C8]">-trash-1</code> for duplicates). Restoring puts the file back with its original filename. Deleting from Trash removes every copy with zero trace.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadTrash()}
              disabled={trashLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold bg-white border border-[#CDBEAA] rounded hover:border-[#7A241D] shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${trashLoading ? 'animate-spin' : ''}`} />
              <span>Refresh Trash</span>
            </button>
          </div>

          {trashLoading ? (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-10 text-center text-sm text-[#6B5E52]">
              Loading Trash...
            </div>
          ) : trashItems.length === 0 ? (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-10 text-center text-sm text-[#6B5E52] space-y-2">
              <Trash2 className="w-8 h-8 mx-auto text-[#CDBEAA]" />
              <p className="font-semibold text-[#1F1A16]">Trash is empty</p>
              <p className="text-xs">
                When you delete an image, video, or document from the Active Library, it moves here as{' '}
                <code className="font-mono-tabular bg-[#FAF7F2] px-1 rounded">name-trash.ext</code> before permanent deletion.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {trashItems.map((item) => {
                const isBusy = trashBusyId === item.id;
                const isConfirmingDel = confirmDeleteTrashId === item.id;
                const hasConflict = trashConflictId === item.id;
                const ext = (item.fileExt || item.originalFilename.split('.').pop() || item.mediaType).toUpperCase();
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-[#E4D9C8] rounded-xl overflow-hidden flex flex-col text-xs"
                  >
                    <div className="w-full aspect-square bg-[#FAF7F2] border-b border-[#F3ECE1] flex items-center justify-center p-2 overflow-hidden relative">
                      <TrashThumbnail item={item} token={token} />
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-[#7A241D] text-white">
                        {ext}
                      </span>
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                      <div className="space-y-1 min-w-0">
                        <p
                          className="font-semibold text-[#7A241D] font-mono-tabular truncate"
                          title={item.trashFilename}
                        >
                          {item.trashFilename}
                        </p>
                        <p className="text-[11px] text-[#1F1A16] truncate" title={item.originalFilename}>
                          Original: <span className="font-medium font-mono-tabular">{item.originalFilename}</span>
                        </p>
                        <p className="text-[10px] text-[#6B5E52]">
                          {formatBytesCompact(item.sizeBytes)} · {item.originalFolder || 'uploads'}
                        </p>
                        <p className="text-[10px] text-[#8C7E70]">
                          Deleted {formatDeletedDate(item.deletedAt)}
                        </p>
                        {item.stillReferencedCount ? (
                          <p className="text-[10px] font-semibold text-[#8A5A00]">
                            Referenced by {item.stillReferencedCount} store slot(s)
                          </p>
                        ) : null}
                      </div>

                      {hasConflict ? (
                        <div className="space-y-1.5 pt-2 border-t border-[#F3ECE1]">
                          <p className="text-[10px] text-[#7A241D] font-semibold">
                            "{item.originalFilename}" already exists in active storage.
                          </p>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleRestoreTrash(item, true)}
                              className="flex-1 py-1.5 px-2 font-semibold text-white bg-[#2E6F40] hover:bg-[#245932] rounded cursor-pointer disabled:opacity-60"
                            >
                              {isBusy ? 'Replacing...' : 'Replace Existing'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setTrashConflictId('')}
                              className="py-1.5 px-2 font-semibold border border-[#CDBEAA] rounded text-[#4A3F35] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : isConfirmingDel ? (
                        <div className="space-y-1.5 pt-2 border-t border-[#F3ECE1]">
                          <p className="text-[10px] text-[#7A241D] font-semibold">
                            Delete permanently? Zero trace will remain.
                          </p>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDeleteTrashForever(item)}
                              className="flex-1 py-1.5 px-2 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer disabled:opacity-60"
                            >
                              {isBusy ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteTrashId('')}
                              className="py-1.5 px-2 font-semibold border border-[#CDBEAA] rounded text-[#4A3F35] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 pt-2 border-t border-[#F3ECE1]">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleRestoreTrash(item, false)}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 font-semibold text-[#2E6F40] bg-[#EDF7F0] border border-[#B7DFC3] hover:bg-[#DFF1E5] rounded cursor-pointer disabled:opacity-60"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{isBusy ? 'Working...' : 'Restore'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setTrashConflictId('');
                              setConfirmDeleteTrashId(item.id);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 font-semibold text-[#7A241D] bg-white border border-[#F5B7B1] hover:bg-[#FDECEC] rounded cursor-pointer disabled:opacity-60"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete Forever</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>

      {/* GitHub-Safe Binary Media Vault & Portable Backup (.zip) */}
      <div className="bg-[#FAF7F2] border border-[#DFD1B8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#2E6F40] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#1F1A16]">
              GitHub-Safe Media Vault Active ({vaultInfo?.vaultCount ?? items.length} binary file(s)
              protected in DB vault)
            </p>
            <p className="text-[11px] text-[#4A3F35] mt-0.5">
              Every uploaded file (JPEG, PNG, WebP, GIF, SVG, MP4, WebM, PDF, DOC, XLS, CSV, TXT) is
              mirrored in SQLite / MySQL / PostgreSQL and auto-restored to{' '}
              <code className="font-mono-tabular bg-white px-1 rounded border border-[#E4D9C8]">
                {vaultInfo?.uploadsDir || './uploads'}
              </code>{' '}
              if a GitHub import resets files.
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

      {/* Duplicate Media Finder & Cleaner Panel */}
      {dupPanelOpen && (
        <div className="bg-white border-2 border-[#7A241D]/30 rounded-xl p-5 space-y-4 text-xs shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#7A241D]" />
                <span>Duplicate Image &amp; File Finder</span>
              </h2>
              <p className="text-[11px] text-[#6B5E52] mt-0.5">
                {dupLoading
                  ? 'Scanning binary SHA-256 hashes, URLs & filenames across Media Library...'
                  : dupGroups.length === 0
                    ? 'No duplicate media files detected in your library.'
                    : `Found ${dupGroups.length} duplicate group(s) · ${dupTotalCount} extra copy(ies) · ${formatBytesCompact(dupReclaimableBytes)} reclaimable. Store URLs using deleted copies automatically remap to the Primary file.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {dupGroups.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setDupSelectedIds(dupGroups.flatMap((g) => g.duplicateIds))}
                    className="px-3 py-1.5 font-semibold border border-[#CDBEAA] rounded bg-[#FAF7F2] hover:border-[#7A241D] cursor-pointer"
                  >
                    Select Extra Copies ({dupGroups.flatMap((g) => g.duplicateIds).length})
                  </button>
                  <button
                    type="button"
                    disabled={cleaningDups || dupSelectedIds.length === 0}
                    onClick={() => void handleDeleteSelectedDuplicates()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] disabled:opacity-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {cleaningDups
                        ? 'Cleaning Duplicates...'
                        : `Delete Selected Duplicates (${dupSelectedIds.length})`}
                    </span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setDupPanelOpen(false)}
                className="p-1.5 text-[#6B5E52] hover:text-[#1F1A16] border border-[#E4D9C8] rounded cursor-pointer"
                title="Close Duplicate Finder"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!dupLoading && dupGroups.length > 0 && (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {dupGroups.map((group) => (
                <div
                  key={group.groupKey}
                  className="border border-[#E4D9C8] rounded-lg p-3 bg-[#FAF7F2] space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#1F1A16]">
                      {group.items.length} copies ·{' '}
                      {group.reason === 'identical_content'
                        ? 'Identical File Content (SHA-256)'
                        : group.reason === 'same_url'
                          ? 'Duplicate Library Entry (Same URL)'
                          : 'Same Filename & File Size'}
                    </span>
                    <span className="text-[#2E6F40] font-semibold">
                      Reclaim {formatBytesCompact(group.reclaimableBytes)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {group.items.map((gi) => {
                      const checked = dupSelectedIds.includes(gi.id);
                      return (
                        <label
                          key={gi.id}
                          className={`flex items-center gap-2.5 p-2 rounded border bg-white ${
                            gi.isPrimary
                              ? 'border-[#2E6F40]/50'
                              : checked
                                ? 'border-[#7A241D]'
                                : 'border-[#E4D9C8]'
                          } cursor-pointer`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setDupSelectedIds((prev) =>
                                prev.includes(gi.id)
                                  ? prev.filter((x) => x !== gi.id)
                                  : [...prev, gi.id],
                              )
                            }
                            className="accent-[#7A241D] shrink-0"
                          />
                          <div className="w-11 h-11 rounded border border-[#E4D9C8] overflow-hidden shrink-0">
                            <MediaThumbnail item={gi} compact />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-[#1F1A16] truncate">
                              {gi.title || gi.filename}
                            </p>
                            <p className="text-[10px] text-[#6B5E52] truncate">{gi.url}</p>
                            <div className="flex flex-wrap items-center gap-1 mt-0.5">
                              {gi.isPrimary ? (
                                <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-[#EDF7F0] text-[#2E6F40]">
                                  PRIMARY (KEEP)
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-[#FDECEC] text-[#7A241D]">
                                  DUPLICATE
                                </span>
                              )}
                              {gi.inUse && (
                                <span className="px-1.5 py-0.5 text-[9px] font-semibold rounded bg-[#FFF8E7] text-[#8A5A00]">
                                  In Store Use
                                </span>
                              )}
                              <span className="text-[10px] text-[#6B5E52]">
                                {formatBytesCompact(gi.sizeBytes)}
                              </span>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Register External Media or Document URL */}
      <form
        onSubmit={handleAddExternalUrl}
        className="bg-white border border-[#E4D9C8] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs"
      >
        <div className="md:col-span-5">
          <label className="block font-semibold text-[#4A3F35] mb-1">
            Register External Image, GIF, Video or Document URL
          </label>
          <input
            type="url"
            required
            value={extUrl}
            onChange={(e) => setExtUrl(e.target.value)}
            placeholder="https://cdn.example.com/banner.gif or brochure.pdf"
            className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block font-semibold text-[#4A3F35] mb-1">Asset Title</label>
          <input
            type="text"
            value={extTitle}
            onChange={(e) => setExtTitle(e.target.value)}
            placeholder="e.g. Festival Hero Banner"
            className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block font-semibold text-[#4A3F35] mb-1">Media Type</label>
          <select
            value={extType}
            onChange={(e) => setExtType(e.target.value as 'image' | 'video' | 'document')}
            className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          >
            <option value="image">Image / GIF</option>
            <option value="video">Video</option>
            <option value="document">Document (PDF/DOC)</option>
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

      {/* Filter + View Mode + Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          {(
            [
              ['all', `All (${items.length})`],
              ['image', `Images (${imageCount})`],
              ['gif', `GIF (${gifCount})`],
              ['video', `Videos (${videoCount})`],
              ['document', `Docs (${docCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterType(key)}
              className={`px-3 py-1.5 font-semibold rounded border whitespace-nowrap cursor-pointer ${
                filterType === key
                  ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                  : 'bg-white text-[#4A3F35] border-[#E4D9C8]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#E4D9C8] rounded-md overflow-hidden bg-white text-xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#7A241D] text-white' : 'text-[#4A3F35] hover:bg-[#FAF7F2]'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold border-l border-[#E4D9C8] cursor-pointer ${
                viewMode === 'list' ? 'bg-[#7A241D] text-white' : 'text-[#4A3F35] hover:bg-[#FAF7F2]'
              }`}
              title="List View"
            >
              <ListIcon className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#8C7E70] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ext (gif/pdf), folder..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-[#E4D9C8] rounded-md bg-white"
            />
          </div>
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {filtered.length > 0 && (
        <div className="bg-white border border-[#E4D9C8] rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 font-semibold text-[#1F1A16] cursor-pointer">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleSelectAllVisible}
                className="accent-[#7A241D]"
              />
              <span>
                {allVisibleSelected
                  ? `Deselect Visible (${visibleIds.length})`
                  : `Select All Visible (${visibleIds.length})`}
              </span>
            </label>
            {selectedIds.length > 0 && (
              <span className="px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] font-semibold text-[#7A241D]">
                {selectedIds.length} selected
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-2.5 py-1 border border-[#CDBEAA] rounded text-[#4A3F35] hover:bg-[#FAF7F2] cursor-pointer"
                >
                  Clear Selection
                </button>
                <button
                  type="button"
                  disabled={bulkDeleting}
                  onClick={() => void handleBulkDelete()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] disabled:opacity-50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {bulkDeleting
                      ? 'Deleting...'
                      : `Bulk Delete Selected (${selectedIds.length})`}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main Split View: Media Grid or List + Metadata Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={selected ? 'lg:col-span-8' : 'lg:col-span-12'}>
          {loading ? (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-10 text-center text-sm text-[#6B5E52]">
              Loading Media Library...
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-10 text-center space-y-3 text-sm text-[#6B5E52]">
              <p>
                No matching images, GIFs, videos, or documents found. Upload files above or click{' '}
                <strong>Scan Store Media</strong> to index all product &amp; banner images.
              </p>
              <button
                type="button"
                disabled={scanningStore}
                onClick={() => void handleScanStoreAssets()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanningStore ? 'animate-spin' : ''}`} />
                <span>Scan Store &amp; Uploads Folder Now</span>
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {filtered.map((item) => {
                const isActive = selected?.id === item.id;
                const isChecked = selectedIds.includes(item.id);
                const ext = getFileExtension(item).toUpperCase();
                return (
                  <div
                    key={item.id}
                    className={`relative bg-white border rounded-xl overflow-hidden flex flex-col ${
                      isActive
                        ? 'border-[#7A241D] ring-2 ring-[#7A241D]/20'
                        : isChecked
                          ? 'border-[#7A241D]'
                          : 'border-[#E4D9C8]'
                    }`}
                  >
                    <label
                      className="absolute top-2 left-2 z-10 w-5 h-5 rounded bg-white/95 border border-[#CDBEAA] flex items-center justify-center shadow-sm cursor-pointer"
                      title="Select for bulk delete"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectId(item.id)}
                        className="accent-[#7A241D] cursor-pointer"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => openInspector(item)}
                      className="w-full aspect-square bg-[#FAF7F2] border-b border-[#F3ECE1] flex items-center justify-center p-2 cursor-pointer overflow-hidden"
                    >
                      <MediaThumbnail item={item} />
                    </button>
                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-2 text-xs">
                      <div>
                        <p className="font-semibold text-[#1F1A16] truncate" title={item.title}>
                          {item.title || item.filename}
                        </p>
                        <p className="text-[10px] text-[#6B5E52] uppercase">
                          {ext || item.mediaType} · {formatBytesCompact(item.sizeBytes)} ·{' '}
                          {item.folder || 'general'}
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
                        <div className="flex items-center gap-1">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            title="Open file in new tab"
                            className="p-1 text-[#4A3F35] hover:bg-[#FAF7F2] rounded"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            title="Delete from Media Library & uploads"
                            className="p-1 text-[#7A241D] hover:bg-[#FDECEC] rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF7F2] border-b border-[#E4D9C8] text-[#6B5E52] uppercase text-[10px]">
                    <th className="p-3 w-8">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAllVisible}
                        className="accent-[#7A241D]"
                      />
                    </th>
                    <th className="p-3 w-16">Preview</th>
                    <th className="p-3">File / Title</th>
                    <th className="p-3">Format</th>
                    <th className="p-3">Size</th>
                    <th className="p-3">Folder</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE1]">
                  {filtered.map((item) => {
                    const isActive = selected?.id === item.id;
                    const isChecked = selectedIds.includes(item.id);
                    const ext = getFileExtension(item).toUpperCase();
                    return (
                      <tr
                        key={item.id}
                        className={isActive ? 'bg-[#FFFDF9]' : 'hover:bg-[#FAF7F2]/60'}
                      >
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectId(item.id)}
                            className="accent-[#7A241D] cursor-pointer"
                          />
                        </td>
                        <td className="p-2">
                          <button
                            type="button"
                            onClick={() => openInspector(item)}
                            className="w-12 h-12 rounded border border-[#E4D9C8] overflow-hidden flex items-center justify-center bg-[#FAF7F2] cursor-pointer"
                          >
                            <MediaThumbnail item={item} compact />
                          </button>
                        </td>
                        <td className="p-3 max-w-[260px]">
                          <button
                            type="button"
                            onClick={() => openInspector(item)}
                            className="text-left font-semibold text-[#1F1A16] hover:text-[#7A241D] truncate block w-full cursor-pointer"
                          >
                            {item.title || item.filename}
                          </button>
                          <p className="text-[11px] text-[#6B5E52] truncate font-mono-tabular">
                            {item.url}
                          </p>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#FAF7F2] border border-[#E4D9C8] text-[#1F1A16]">
                            {ext || item.mediaType}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap text-[#4A3F35] font-mono-tabular">
                          {formatBytesCompact(item.sizeBytes)}
                        </td>
                        <td className="p-3 whitespace-nowrap text-[#6B5E52]">
                          {item.folder || 'general'}
                        </td>
                        <td className="p-3 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopyUrl(item.url)}
                              className="px-2 py-1 border border-[#E4D9C8] rounded hover:bg-[#FAF7F2] cursor-pointer"
                              title="Copy URL"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-1 border border-[#E4D9C8] rounded hover:bg-[#FAF7F2] text-[#4A3F35]"
                              title="Open file"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => void handleDelete(item)}
                              className="px-2 py-1 border border-[#F5B7B1] rounded text-[#7A241D] hover:bg-[#FDECEC] cursor-pointer"
                              title="Delete permanently"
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
            <div className="w-full h-48 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg flex items-center justify-center p-2 overflow-hidden">
              {selected.mediaType === 'video' ? (
                <video
                  src={selected.url}
                  controls
                  className="max-w-full max-h-full rounded"
                />
              ) : selected.mediaType === 'document' ? (
                <div className="flex flex-col items-center gap-2 text-center">
                  <MediaThumbnail item={selected} />
                  <a
                    href={selected.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1 bg-[#1F1A16] text-white rounded text-[11px] font-semibold"
                  >
                    <Download className="w-3 h-3" />
                    <span>Open / Download Document</span>
                  </a>
                </div>
              ) : selected.is360 || selected.imageMotion?.is360 || (selected.imageMotion?.motionEffect && selected.imageMotion.motionEffect !== 'none') ? (
                <SmartMotionMedia
                  src={selected.url}
                  alt={selected.altText || selected.title}
                  motion={{...selected.imageMotion, is360: Boolean(selected.is360 || selected.imageMotion?.is360)}}
                  className="w-full h-full rounded"
                  imgClassName="object-contain"
                  compactControls
                />
              ) : (
                <ResilientImage
                  src={selected.url}
                  alt={selected.altText || selected.title}
                  className="store-fit-frame max-w-full max-h-full object-contain"
                />
              )}
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] text-[#6B5E52] bg-[#FAF7F2] p-2 rounded border border-[#EFE6D8]">
              <span>
                Format: <strong className="uppercase">{getFileExtension(selected) || selected.mediaType}</strong>
              </span>
              <span>·</span>
              <span>
                Size: <strong>{formatBytesCompact(selected.sizeBytes)}</strong>
              </span>
              <span>·</span>
              <span>
                Type: <strong className="capitalize">{selected.mediaType}</strong>
              </span>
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
            {selected.mediaType === 'image' && (
              <ImageMotionControl
                imageUrl={selected.originalImageUrl || selected.url}
                value={{
                  ...(selected.imageMotion || {}),
                  is360: Boolean(selected.is360 || selected.imageMotion?.is360),
                  originalImageUrl: selected.originalImageUrl,
                  converted360Url: selected.is360 ? selected.url : selected.imageMotion?.converted360Url,
                }}
                onChange={(next) => void handleUpdateMediaMotion(next)}
                onConvert360Server={handleConvert360}
                onRestoreNormalServer={handleRestoreNormal}
                converting={converting360}
                label={selected.is360 ? '360° Active — Restore or Edit Motion' : 'Convert to 360° / Motion Effects'}
                compact
                defaultOpen={Boolean(selected.is360)}
              />
            )}
            <div className="space-y-2 pt-1">
              <label
                className={`w-full py-2 px-3 flex items-center justify-center gap-2 font-semibold border border-[#B58938] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#7A241D] rounded cursor-pointer ${
                  replacing ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{replacing ? 'Replacing & Clearing Cache...' : 'Replace Old File on Server'}</span>
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
                  onChange={(e) => void handleReplaceMedia(e)}
                  className="hidden"
                />
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingMeta}
                  className="flex-1 py-2 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
                >
                  {savingMeta ? 'Saving...' : 'Save Metadata'}
                </button>
                <button
                  type="button"
                  disabled={deletingId === selected.id}
                  onClick={() => void handleDelete(selected)}
                  className="px-3 py-2 font-semibold text-[#7A241D] border border-[#F5B7B1] hover:bg-[#FDECEC] rounded cursor-pointer disabled:opacity-60"
                >
                  {deletingId === selected.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
        </>
      )}
    </div>
  );
}

interface MediaPickerModalProps {
  isOpen: boolean;
  token: string;
  mediaFilter?: 'all' | 'image' | 'video' | 'document';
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
  const [viewMode, setViewMode] = useState<MediaViewMode>('grid');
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
      const lower = file.name.toLowerCase();
      const isVideo = file.type.startsWith('video/') || /\.(mp4|webm)$/.test(lower);
      const isDoc = /\.(pdf|doc|docx|xls|xlsx|csv|txt)$/.test(lower);
      const dataBase64 = await readFileAsDataUrlSafe(file, isVideo || isDoc ? 20 : 10);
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
        mediaType?: 'image' | 'video' | 'document';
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
        mediaType: data.mediaType || (isVideo ? 'video' : isDoc ? 'document' : 'image'),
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
      (item.title || '').toLowerCase().includes(q) ||
      (item.filename || '').toLowerCase().includes(q) ||
      getFileExtension(item).includes(q);
    return matchesFilter && matchesSearch;
  });

  return (
    <PortalModal onClose={onClose} ariaLabel="Select from Media Library" zIndexClass="z-[9999]">
      <div className="bg-white border border-[#E4D9C8] rounded-xl max-w-4xl w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 border-b border-[#E4D9C8] flex flex-wrap items-center justify-between gap-3 bg-[#FAF7F2] shrink-0">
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
                      ? 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml'
                      : mediaFilter === 'document'
                        ? '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt'
                        : 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,video/mp4,video/webm,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt'
                }
                disabled={uploading}
                onChange={(e) => void handleQuickUpload(e)}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Media Library"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#CDBEAA] bg-white text-xs font-semibold text-[#1F1A16] hover:bg-[#F3ECE1] cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-b border-[#F3ECE1] flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-[#8C7E70] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search images, GIFs, videos & documents..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div className="inline-flex border border-[#E4D9C8] rounded overflow-hidden text-xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#7A241D] text-white' : 'bg-white text-[#4A3F35]'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 border-l border-[#E4D9C8] cursor-pointer ${
                viewMode === 'list' ? 'bg-[#7A241D] text-white' : 'bg-white text-[#4A3F35]'
              }`}
              title="List View"
            >
              <ListIcon className="w-3.5 h-3.5" />
            </button>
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
          ) : viewMode === 'grid' ? (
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
                  <div className="w-full aspect-square bg-[#FAF7F2] flex items-center justify-center p-1 overflow-hidden">
                    <MediaThumbnail item={item} />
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
          ) : (
            <div className="divide-y divide-[#F3ECE1] border border-[#E4D9C8] rounded-lg">
              {visible.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-[#FAF7F2] flex items-center gap-3 text-xs cursor-pointer"
                >
                  <div className="w-10 h-10 rounded border border-[#E4D9C8] overflow-hidden shrink-0">
                    <MediaThumbnail item={item} compact />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#1F1A16] truncate">
                      {item.title || item.filename}
                    </p>
                    <p className="text-[11px] text-[#6B5E52] truncate">{item.url}</p>
                  </div>
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-[#FAF7F2] border border-[#E4D9C8]">
                    {getFileExtension(item) || item.mediaType}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </PortalModal>
  );
}
