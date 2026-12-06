import {ArrowRight, Gift, Minus, Plus, Trash2, X} from 'lucide-react';
import {createPortal} from 'react-dom';
import {
  formatCurrency,
  type CartItem,
  type CurrencyCode,
  type Product,
} from '../lib/storeTypes.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products: Product[];
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onClose: () => void;
  onUpdateQty: (
    productId: string,
    variantId: string,
    delta: number,
    customVariantLabel?: string,
  ) => void;
  onRemoveItem: (productId: string, variantId: string, customVariantLabel?: string) => void;
  onQuickAddProduct?: (product: Product) => void;
  onGoToCartPage: () => void;
}

export function CartDrawer({
  open,
  items,
  products,
  currency,
  rates,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onQuickAddProduct,
  onGoToCartPage,
}: CartDrawerProps) {
  if (!open || typeof document === 'undefined') return null;

  let subtotal = 0;
  let prepaidGiftEligible = false;
  const crossSellIds = new Set<string>();
  const cartProductIds = new Set(items.map((i) => i.productId));

  const resolved = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const optEntries = Object.entries(item.selectedOptions || {}).filter(([, v]) => Boolean(v));
      const matchedByAttrs =
        optEntries.length > 0
          ? product.variants.find(
              (v) =>
                v.enabled !== false &&
                v.attributes &&
                optEntries.every(
                  ([k, val]) =>
                    String(v.attributes?.[k] || '').toLowerCase() === String(val).toLowerCase(),
                ),
            )
          : undefined;
      const variant =
        matchedByAttrs ||
        product.variants.find((v) => v.id === item.variantId) ||
        product.variants[0];

      let termPriceDelta = 0;
      let termImageUrl = '';
      if (!matchedByAttrs && optEntries.length > 0 && Array.isArray(product.attributes)) {
        for (const [attrName, optVal] of optEntries) {
          const attrDef = product.attributes.find(
            (a) => a.name.toLowerCase() === attrName.toLowerCase(),
          );
          const term = attrDef?.terms?.find(
            (t) => t.label.toLowerCase() === String(optVal).toLowerCase(),
          );
          if (term) {
            if (typeof term.priceDelta === 'number') termPriceDelta += term.priceDelta;
            if (!termImageUrl && term.imageUrl) termImageUrl = term.imageUrl;
          }
        }
      }

      const unitPrice = Math.max(
        1,
        product.salePrice + (variant?.priceDelta || 0) + termPriceDelta,
      );
      const displayLabel =
        item.customVariantLabel ||
        (optEntries.length > 0
          ? optEntries.map(([k, v]) => `${k}: ${v}`).join(' · ')
          : variant?.label || 'Standard');
      const displayImage = termImageUrl || variant?.imageUrl || product.imageUrl;

      subtotal += unitPrice * item.quantity;
      if (product.prepaidBonusEligible) prepaidGiftEligible = true;
      (product.crossSellProductIds || []).forEach((id) => {
        if (!cartProductIds.has(id)) crossSellIds.add(id);
      });
      return {item, product, variant, unitPrice, displayLabel, displayImage};
    })
    .filter(Boolean) as Array<{
    item: CartItem;
    product: Product;
    variant: Product['variants'][0] | undefined;
    unitPrice: number;
    displayLabel: string;
    displayImage: string;
  }>;

  if (subtotal >= 999) prepaidGiftEligible = true;
  const crossSellProducts = Array.from(crossSellIds)
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 3);

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 h-dvh z-50 flex justify-start bg-[#1F1A16]/45 backdrop-blur-[2px]"
    >
      <div
        className="w-full max-w-md bg-[#FAF7F2] h-full shadow-2xl border-r border-[#E4D9C8] flex flex-col animate-drawer-left"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag"
      >
        <div className="px-6 py-4 border-b border-[#E4D9C8] flex items-center justify-between bg-white">
          <h2 className="font-display text-2xl font-semibold text-[#1F1A16]">Your Sacred Bag</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-1.5 text-[#6B5E52] hover:text-[#1F1A16] rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {resolved.length === 0 ? (
            <div className="text-center py-16">
              <p className="font-display text-2xl text-[#1F1A16] mb-2">Your bag is empty</p>
              <p className="text-sm text-[#6B5E52]">
                Explore certified Nepali Rudraksha beads and handcrafted brass idols.
              </p>
            </div>
          ) : (
            <>
              {resolved.map(({item, product, unitPrice, displayLabel, displayImage}) => (
                <div
                  key={`${item.productId}-${item.variantId}-${item.customVariantLabel || ''}`}
                  className="bg-white border border-[#E4D9C8] rounded-lg p-3.5 flex gap-3.5"
                >
                  <div className="w-20 h-20 rounded bg-[#F3ECE1] overflow-hidden shrink-0">
                    <ResilientImage
                      src={displayImage}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-base font-semibold text-[#1F1A16] leading-snug truncate">
                        {product.name}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveItem(item.productId, item.variantId, item.customVariantLabel)
                        }
                        aria-label={`Remove ${product.name}`}
                        className="text-[#8C7E70] hover:text-[#7A241D] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#6B5E52] truncate mb-2">{displayLabel}</p>
                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E4D9C8] rounded bg-[#FAF7F2]">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(
                              item.productId,
                              item.variantId,
                              -1,
                              item.customVariantLabel,
                            )
                          }
                          className="w-7 h-7 flex items-center justify-center text-[#1F1A16] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(
                              item.productId,
                              item.variantId,
                              1,
                              item.customVariantLabel,
                            )
                          }
                          className="w-7 h-7 flex items-center justify-center text-[#1F1A16] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-[#1F1A16] tabular-nums">
                        {formatCurrency(unitPrice * item.quantity, currency, rates)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {prepaidGiftEligible && (
                <div className="bg-[#F8F2E6] border border-[#B58938] rounded-lg p-3.5 flex items-center gap-3">
                  <div className="w-12 h-12 rounded overflow-hidden shrink-0 border border-[#E4D9C8]">
                    <ResilientImage
                      src="/src/assets/images/product_five_mukhi_rudraksha_1796471960860.jpg"
                      alt="Free 5 Mukhi Nepali Rudraksha"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7A241D]">
                      <Gift className="w-3.5 h-3.5" />
                      <span>Prepaid Bonus Included</span>
                    </div>
                    <p className="text-xs font-medium text-[#1F1A16] truncate">
                      FREE 5 Mukhi Nepali Rudraksha (worth {formatCurrency(841, currency, rates)})
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#2E6F40] shrink-0">FREE</span>
                </div>
              )}

              {crossSellProducts.length > 0 && onQuickAddProduct && (
                <div className="pt-2 border-t border-[#E4D9C8] space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9A6F26]">
                    Pair With Your Sacred Bag
                  </p>
                  {crossSellProducts.map((cs) => (
                    <div
                      key={cs.id}
                      className="flex items-center gap-2.5 bg-white border border-[#E4D9C8] rounded-lg p-2.5"
                    >
                      <ResilientImage
                        src={cs.imageUrl}
                        alt={cs.name}
                        className="w-11 h-11 rounded object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#1F1A16] truncate">{cs.name}</p>
                        <p className="text-[11px] font-bold text-[#7A241D] tabular-nums">
                          {formatCurrency(cs.salePrice, currency, rates)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickAddProduct(cs)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-[#F3ECE1] hover:bg-[#EAE0CF] text-[#1F1A16] border border-[#CDBEAA] rounded cursor-pointer"
                      >
                        + Add
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {resolved.length > 0 && (
          <div className="p-6 border-t border-[#E4D9C8] bg-white space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6B5E52]">Subtotal (Free Shiprocket Delivery)</span>
              <span className="text-lg font-bold text-[#1F1A16] tabular-nums">
                {formatCurrency(subtotal, currency, rates)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToCartPage();
              }}
              className="w-full h-12 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md transition-colors cursor-pointer"
            >
              <span>Proceed to Cart &amp; Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
