import {ArrowRight, Gift, Minus, Plus, Trash2, Truck, X} from 'lucide-react';
import {createPortal} from 'react-dom';
import {getCartWidgetStylePreset} from '../lib/commerceDesignPresets.ts';
import {
  DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
  formatCurrency,
  resolveProductOfferDisplay,
  type CartCustomColorsConfig,
  type CartItem,
  type CurrencyCode,
  type Product,
  type ProductOfferConfig,
  type StorefrontShippingDisplayConfig,
} from '../lib/storeTypes.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products: Product[];
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  cartWidgetStyleId?: number;
  buttonStyleId?: number;
  cartColors?: CartCustomColorsConfig;
  storefrontShipping?: StorefrontShippingDisplayConfig;
  freeShippingBarEnabled?: boolean;
  freeShippingThresholdInr?: number;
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
  onGoToCheckoutPage?: () => void;
}

export function CartDrawer({
  open,
  items,
  products,
  currency,
  rates,
  cartWidgetStyleId = 1,
  cartColors,
  storefrontShipping,
  freeShippingBarEnabled = true,
  freeShippingThresholdInr = 999,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onQuickAddProduct,
  onGoToCartPage,
  onGoToCheckoutPage,
}: CartDrawerProps) {
  if (!open || typeof document === 'undefined') return null;

  const cartStyle = getCartWidgetStylePreset(cartWidgetStyleId);
  const pal =
    cartColors?.customColorsEnabled
      ? {
          bg: cartColors.bgColor || cartStyle.palette.bg,
          surface: cartColors.surfaceBgColor || cartStyle.palette.surface,
          text: cartColors.textColor || cartStyle.palette.text,
          muted: cartColors.mutedTextColor || cartStyle.palette.muted,
          accent: cartColors.accentColor || cartStyle.palette.accent,
          accentText: cartColors.buttonTextColor || cartStyle.palette.accentText,
          border: cartColors.borderColor || cartStyle.palette.border,
          btnBg: cartColors.buttonBgColor || cartColors.accentColor || cartStyle.palette.accent,
          btnFg: cartColors.buttonTextColor || cartStyle.palette.accentText,
        }
      : {
          ...cartStyle.palette,
          btnBg: cartStyle.palette.accent,
          btnFg: cartStyle.palette.accentText,
        };
  const isRight = cartStyle.archetype.drawerSide === 'right';
  const cardPad = cartStyle.archetype.drawerCardStyle === 'compact' ? 'p-2.5' : 'p-3.5';
  const cardShadow = cartStyle.archetype.drawerCardStyle === 'elevated' ? 'shadow-md' : '';

  let subtotal = 0;
  const crossSellIds = new Set<string>();
  const cartProductIds = new Set(items.map((i) => i.productId));
  const pairedOfferLines: Array<{
    key: string;
    parentProduct: Product;
    offer: ProductOfferConfig;
    offerProduct: Product;
    quantity: number;
    display: ReturnType<typeof resolveProductOfferDisplay>;
  }> = [];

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
      if (Array.isArray(product.productOffers)) {
        for (const offer of product.productOffers) {
          const offerProd = products.find((p) => p.id === offer.offerProductId);
          if (!offerProd) continue;
          const display = resolveProductOfferDisplay(offer, offerProd, currency, rates);
          subtotal += display.unitInr * item.quantity;
          pairedOfferLines.push({
            key: `${item.productId}-${item.variantId}-${offer.id}`,
            parentProduct: product,
            offer,
            offerProduct: offerProd,
            quantity: item.quantity,
            display,
          });
        }
      }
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

  const crossSellProducts = Array.from(crossSellIds)
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 3);

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`storefront-portal fixed inset-0 h-dvh z-50 flex ${
        isRight ? 'justify-end' : 'justify-start'
      } bg-[#1F1A16]/45 backdrop-blur-[2px]`}
    >
      <div
        style={{
          backgroundColor: pal.bg,
          color: pal.text,
          borderColor: pal.border,
        }}
        className={`w-full max-w-md h-full shadow-2xl flex flex-col ${
          isRight ? 'border-l animate-drawer-right' : 'border-r animate-drawer-left'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag"
      >
        <div
          style={{backgroundColor: pal.surface, borderColor: pal.border}}
          className="px-6 py-4 border-b flex items-center justify-between"
        >
          <div>
            <h2 style={{color: pal.text}} className="font-display text-2xl font-semibold">
              Your Sacred Bag
            </h2>
            <p style={{color: pal.muted}} className="text-[11px]">
              {cartStyle.code} · {cartStyle.archetype.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            style={{color: pal.muted}}
            className="p-1.5 hover:opacity-80 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Milestone Progress Bar */}
        {freeShippingBarEnabled &&
          (() => {
            const threshold = Math.max(1, Number(freeShippingThresholdInr) || 999);
            const remaining = Math.max(0, threshold - subtotal);
            const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
            const unlocked = remaining <= 0 && subtotal > 0;
            return (
            <div
              style={{
                backgroundColor: unlocked ? '#EDF7EE' : pal.surface,
                borderColor: pal.border,
              }}
              className="px-6 py-3 border-b space-y-1.5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Truck
                  className="w-4 h-4 shrink-0"
                  style={{color: unlocked ? '#1D5E2A' : pal.accent}}
                />
                {unlocked ? (
                  <span className="text-[#1D5E2A]">
                    Congratulations! You unlocked FREE shipping.
                  </span>
                ) : subtotal > 0 ? (
                  <span style={{color: pal.text}}>
                    Add{' '}
                    <strong style={{color: pal.accent}} className="tabular-nums">
                      {formatCurrency(remaining, currency, rates)}
                    </strong>{' '}
                    more for <strong>FREE shipping</strong>
                  </span>
                ) : (
                  <span style={{color: pal.muted}}>
                    Free shipping on orders above{' '}
                    <strong className="tabular-nums">
                      {formatCurrency(threshold, currency, rates)}
                    </strong>
                  </span>
                )}
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#E4D9C8]/70 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: unlocked ? '#1D5E2A' : pal.accent,
                  }}
                />
              </div>
            </div>
            );
          })()}

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {resolved.length === 0 ? (
            <div className="text-center py-16">
              <p style={{color: pal.text}} className="font-display text-2xl mb-2">
                Your bag is empty
              </p>
              <p style={{color: pal.muted}} className="text-sm">
                Explore certified Nepali Rudraksha beads and handcrafted brass idols.
              </p>
            </div>
          ) : (
            <>
              {resolved.map(({item, product, unitPrice, displayLabel, displayImage}) => (
                <div
                  key={`${item.productId}-${item.variantId}-${item.customVariantLabel || ''}`}
                  style={{backgroundColor: pal.surface, borderColor: pal.border}}
                  className={`border rounded-lg ${cardPad} ${cardShadow} flex gap-3.5`}
                >
                  <div
                    style={{borderColor: pal.border}}
                    className="w-20 h-20 rounded bg-[#FAF7F2] border overflow-hidden shrink-0 store-fit-frame"
                  >
                    <ResilientImage
                      src={displayImage}
                      alt={product.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        style={{color: pal.text}}
                        className="font-display text-base font-semibold leading-snug truncate"
                      >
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
                    <p style={{color: pal.muted}} className="text-xs truncate mb-2">
                      {displayLabel}
                    </p>
                    <div className="flex items-center justify-between">
                      <div
                        style={{
                          backgroundColor: pal.bg,
                          borderColor: pal.border,
                          color: pal.text,
                        }}
                        className="inline-flex items-center border rounded"
                      >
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
                          style={{color: pal.text}}
                          className="w-7 h-7 flex items-center justify-center cursor-pointer"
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
                          style={{color: pal.text}}
                          className="w-7 h-7 flex items-center justify-center cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span style={{color: pal.text}} className="text-sm font-bold tabular-nums">
                        {formatCurrency(unitPrice * item.quantity, currency, rates)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {pairedOfferLines.map((row) => (
                <div
                  key={row.key}
                  style={{
                    backgroundColor: pal.surface,
                    borderColor: pal.accent,
                    color: pal.text,
                  }}
                  className="border rounded-lg p-3.5 flex items-center gap-3"
                >
                  <div
                    style={{borderColor: pal.border}}
                    className="w-12 h-12 rounded bg-[#FAF7F2] overflow-hidden shrink-0 border store-fit-frame"
                  >
                    <ResilientImage
                      src={row.offerProduct.imageUrl}
                      alt={row.offerProduct.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      style={{color: pal.accent}}
                      className="flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <Gift className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {row.offer.isFree ? 'Free Paired Offer' : 'Paired Offer'} · Qty{' '}
                        {row.quantity}
                        {row.offer.prepaidOnly ? ' (Prepaid)' : ''}
                      </span>
                    </div>
                    <p style={{color: pal.text}} className="text-xs font-medium truncate">
                      {row.offerProduct.name}{' '}
                      <span style={{color: pal.muted}} className="line-through">
                        {row.display.formattedOriginalPrice}
                      </span>
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#2E6F40] tabular-nums shrink-0">
                    {row.display.isFree
                      ? 'FREE'
                      : formatCurrency(row.display.unitInr * row.quantity, currency, rates)}
                  </span>
                </div>
              ))}

              {crossSellProducts.length > 0 && onQuickAddProduct && (
                <div style={{borderColor: pal.border}} className="pt-2 border-t space-y-2">
                  <p
                    style={{color: pal.accent}}
                    className="text-[11px] font-semibold uppercase tracking-wider"
                  >
                    Pair With Your Sacred Bag
                  </p>
                  {crossSellProducts.map((cs) => (
                    <div
                      key={cs.id}
                      style={{
                        backgroundColor: pal.surface,
                        borderColor: pal.border,
                      }}
                      className="flex items-center gap-2.5 border rounded-lg p-2.5"
                    >
                      <div
                        style={{borderColor: pal.border}}
                        className="w-11 h-11 rounded border bg-[#FAF7F2] overflow-hidden shrink-0 store-fit-frame"
                      >
                        <ResilientImage
                          src={cs.imageUrl}
                          alt={cs.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p style={{color: pal.text}} className="text-xs font-semibold truncate">
                          {cs.name}
                        </p>
                        <p
                          style={{color: pal.accent}}
                          className="text-[11px] font-bold tabular-nums"
                        >
                          {formatCurrency(cs.salePrice, currency, rates)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickAddProduct(cs)}
                        style={{
                          backgroundColor: pal.bg,
                          color: pal.text,
                          borderColor: pal.border,
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold border rounded cursor-pointer hover:opacity-85 shrink-0"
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
          <div
            style={{backgroundColor: pal.surface, borderColor: pal.border}}
            className="p-6 border-t space-y-4"
          >
            <div className="flex items-center justify-between text-sm">
              <span style={{color: pal.muted}}>
                {storefrontShipping?.cartDrawerSubtotalLabel ||
                  DEFAULT_STOREFRONT_SHIPPING_DISPLAY.cartDrawerSubtotalLabel}
              </span>
              <span style={{color: pal.text}} className="text-lg font-bold tabular-nums">
                {formatCurrency(subtotal, currency, rates)}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onGoToCheckoutPage) {
                    onGoToCheckoutPage();
                  } else {
                    onGoToCartPage();
                  }
                }}
                style={
                  cartColors?.customColorsEnabled
                    ? {backgroundColor: pal.btnBg, color: pal.btnFg, borderColor: pal.btnBg}
                    : undefined
                }
                className="store-btn-primary store-btn-checkout store-cart-btn w-full h-11 inline-flex items-center justify-center gap-2 text-sm whitespace-nowrap transition-all cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToCartPage();
                }}
                style={{
                  backgroundColor: pal.bg,
                  color: pal.text,
                  borderColor: pal.border,
                }}
                className="w-full h-10 inline-flex items-center justify-center text-xs font-semibold border rounded-md whitespace-nowrap hover:opacity-85 transition-opacity cursor-pointer"
              >
                View Full Cart
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
