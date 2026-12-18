const WISHLIST_KEY = 'advitya_wishlist_ids_v1';
const RECENTLY_VIEWED_KEY = 'advitya_recently_viewed_ids_v1';
export const WISHLIST_EVENT = 'advitya:wishlist-changed';

function safeReadIds(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0) : [];
  } catch {
    return [];
  }
}

function safeWriteIds(key: string, ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
}

export function getWishlistIds(): string[] {
  return safeReadIds(WISHLIST_KEY);
}

export function isProductWishlisted(productId: string): boolean {
  return getWishlistIds().includes(productId);
}

export function toggleWishlistId(productId: string): {ids: string[]; saved: boolean} {
  const current = getWishlistIds();
  const exists = current.includes(productId);
  const next = exists ? current.filter((id) => id !== productId) : [productId, ...current].slice(0, 50);
  safeWriteIds(WISHLIST_KEY, next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(WISHLIST_EVENT, {detail: {ids: next}}));
  }
  return {ids: next, saved: !exists};
}

export function removeWishlistId(productId: string): string[] {
  const next = getWishlistIds().filter((id) => id !== productId);
  safeWriteIds(WISHLIST_KEY, next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(WISHLIST_EVENT, {detail: {ids: next}}));
  }
  return next;
}

export function recordRecentlyViewed(productId: string): string[] {
  if (!productId) return getRecentlyViewedIds();
  const next = [productId, ...safeReadIds(RECENTLY_VIEWED_KEY).filter((id) => id !== productId)].slice(0, 10);
  safeWriteIds(RECENTLY_VIEWED_KEY, next);
  return next;
}

export function getRecentlyViewedIds(): string[] {
  return safeReadIds(RECENTLY_VIEWED_KEY);
}
