import {Heart, ShoppingBag, Trash2, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {formatCurrency, type CurrencyCode, type Product} from '../lib/storeTypes.ts';
import {
  WISHLIST_EVENT,
  getWishlistIds,
  removeWishlistId,
} from '../lib/storefrontEnhancements.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface WishlistDrawerProps {
  enabled?: boolean;
  products: Product[];
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onSelectProduct: (slug: string) => void;
  onAddToCart: (product: Product) => void;
}

export function WishlistDrawer({
  enabled = true,
  products,
  currency,
  rates,
  onSelectProduct,
  onAddToCart,
}: WishlistDrawerProps) {
  const [open, setOpen] = useState(false);
  const [ids, setIds] = useState<string[]>(() => getWishlistIds());

  useEffect(() => {
    const sync = () => setIds(getWishlistIds());
    window.addEventListener(WISHLIST_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(WISHLIST_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const savedProducts = ids
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  if (!enabled || typeof document === 'undefined') return null;

  return (
    <>
      {savedProducts.length > 0 && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Open saved wishlist (${savedProducts.length} items)`}
          className="fixed bottom-20 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-white border border-[#E4D9C8] text-[#1F1A16] shadow-lg hover:border-[#7A241D] hover:text-[#7A241D] transition-all cursor-pointer"
        >
          <Heart className="w-4 h-4 fill-[#7A241D] text-[#7A241D]" />
          <span className="text-xs font-semibold tabular-nums">Saved ({savedProducts.length})</span>
        </button>
      )}

      {open &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
            className="storefront-portal fixed inset-0 h-dvh z-50 flex justify-end bg-[#1F1A16]/45 backdrop-blur-[2px]"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Saved Wishlist"
              className="w-full max-w-md h-full bg-[#FAF7F2] text-[#1F1A16] border-l border-[#E4D9C8] shadow-2xl flex flex-col animate-drawer-right"
            >
              <div className="px-6 py-4 bg-white border-b border-[#E4D9C8] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 fill-[#7A241D] text-[#7A241D]" />
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">
                      Saved Favorites
                    </h2>
                    <p className="text-[11px] text-[#6B5E52]">
                      {savedProducts.length} saved item{savedProducts.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close wishlist"
                  className="p-1.5 hover:bg-[#FAF7F2] rounded-md text-[#6B5E52] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {savedProducts.length === 0 ? (
                  <div className="text-center py-16 space-y-2">
                    <Heart className="w-10 h-10 mx-auto text-[#CDBEAA]" />
                    <p className="font-display text-2xl text-[#1F1A16]">No saved items yet</p>
                    <p className="text-xs text-[#6B5E52]">
                      Tap the heart icon on any product to save it here for later.
                    </p>
                  </div>
                ) : (
                  savedProducts.map((product) => (
                    <div
                      key={product.id}
                      className="flex gap-3 p-3 bg-white border border-[#E4D9C8] rounded-xl"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          onSelectProduct(product.slug);
                        }}
                        className="w-20 h-20 rounded-lg bg-[#FAF7F2] border border-[#EDE4D8] overflow-hidden shrink-0 cursor-pointer"
                      >
                        <ResilientImage
                          src={product.imageUrl || product.galleryUrls?.[0] || ''}
                          alt={product.name}
                          targetWidth={160}
                          className="w-full h-full object-contain"
                        />
                      </button>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              onSelectProduct(product.slug);
                            }}
                            className="text-left text-sm font-semibold text-[#1F1A16] hover:text-[#7A241D] line-clamp-1 cursor-pointer"
                          >
                            {product.name}
                          </button>
                          <div className="text-sm font-bold text-[#7A241D] tabular-nums mt-0.5">
                            {formatCurrency(product.salePrice, currency, rates)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => {
                              onAddToCart(product);
                              removeWishlistId(product.id);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-[#7A241D] hover:bg-[#621C16] rounded-md cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Move to Bag</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeWishlistId(product.id)}
                            aria-label={`Remove ${product.name} from wishlist`}
                            className="p-1.5 text-[#6B5E52] hover:text-[#9A2323] rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
