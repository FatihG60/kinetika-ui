import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';

export interface CartItem {
  id: string;
  name: string;
  variant: string;
  unitPrice: number;
  qty: number;
  glyph: 'dock' | 'module' | 'cable';
}

export interface CartDrawerMiniProps {
  /** Order subtotal threshold required to unlock complimentary shipping */
  freeShippingThreshold?: number;
  /** Displays promo code input and quick-apply promo chips */
  showPromoInput?: boolean;
  /** Reduces row padding for dense side-drawer layouts */
  compact?: boolean;
  /** Primary accent hex color for shipping progress bar and checkout CTA */
  accentColor?: string;
  /** Optional custom initial items in the bag */
  initialItems?: CartItem[];
  /** Optional callback fired when user clicks checkout */
  onCheckout?: (summary: {
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
    promoCode: string | null;
  }) => void;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

export const DEFAULT_CART_ITEMS: CartItem[] = [
  {
    id: 'item-dock',
    name: 'Core Dock X1',
    variant: 'Obsidian · 512 GB',
    unitPrice: 89,
    qty: 1,
    glyph: 'dock',
  },
  {
    id: 'item-module',
    name: 'Haptic Dial Module',
    variant: 'Anodized Cobalt',
    unitPrice: 38,
    qty: 1,
    glyph: 'module',
  },
  {
    id: 'item-cable',
    name: 'Braided Thunderbolt 5 Link',
    variant: '1.8m · Matte Black',
    unitPrice: 24,
    qty: 1,
    glyph: 'cable',
  },
];

const PROMO_RULES: Record<string, { discountPct: number; label: string }> = {
  KINETIKA10: { discountPct: 10, label: '10% Studio Discount' },
  PRO20: { discountPct: 20, label: '20% Pro Member Tier' },
};

const STANDARD_SHIPPING_FEE = 14;

function formatUsd(val: number): string {
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const ProductGlyph: React.FC<{ kind: CartItem['glyph']; accentColor: string }> = ({
  kind,
  accentColor,
}) => {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#2A2F40] bg-[#0A0B0E]">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        {kind === 'dock' && (
          <>
            <rect x="3" y="6" width="18" height="12" rx="2.5" stroke="#ECEEF2" strokeWidth="1.5" />
            <circle cx="8" cy="12" r="2" fill={accentColor} />
            <path d="M13 10H18M13 14H17" stroke="#9499A6" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
        {kind === 'module' && (
          <>
            <circle cx="12" cy="12" r="7.5" stroke="#ECEEF2" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="3" stroke={accentColor} strokeWidth="1.5" />
            <path d="M12 4.5V7" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
        {kind === 'cable' && (
          <>
            <path
              d="M5 16C5 10 9 8 12 12C15 16 19 14 19 8"
              stroke="#ECEEF2"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <rect x="3.5" y="15.5" width="3" height="4" rx="0.8" fill={accentColor} />
            <rect x="17.5" y="4.5" width="3" height="4" rx="0.8" fill={accentColor} />
          </>
        )}
      </svg>
    </div>
  );
};

export const CartDrawerMini: React.FC<CartDrawerMiniProps> = ({
  freeShippingThreshold = 150,
  showPromoInput = true,
  compact = false,
  accentColor = '#3B82F6',
  initialItems = DEFAULT_CART_ITEMS,
  onCheckout,
  className = '',
}) => {
  const safeThreshold = Number.isFinite(freeShippingThreshold)
    ? Math.max(25, freeShippingThreshold)
    : 150;

  const [items, setItems] = useState<CartItem[]>(initialItems);
  const [promoDraft, setPromoDraft] = useState<string>('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [checkedOut, setCheckedOut] = useState<boolean>(false);

  const onCheckoutRef = useRef(onCheckout);

  useEffect(() => {
    onCheckoutRef.current = onCheckout;
  }, [onCheckout]);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  const totals = useMemo(() => {
    const itemCount = items.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
    const promoRule = appliedPromo ? PROMO_RULES[appliedPromo] : undefined;
    const discount = promoRule ? subtotal * (promoRule.discountPct / 100) : 0;
    const afterDiscount = Math.max(0, subtotal - discount);
    const unlockedFreeShipping = subtotal >= safeThreshold;
    const shipping = items.length === 0 || unlockedFreeShipping ? 0 : STANDARD_SHIPPING_FEE;
    const total = afterDiscount + shipping;
    const remainingForFree = Math.max(0, safeThreshold - subtotal);
    const shippingProgress = Math.min(100, (subtotal / safeThreshold) * 100);
    return {
      itemCount,
      subtotal,
      discount,
      shipping,
      total,
      unlockedFreeShipping,
      remainingForFree,
      shippingProgress,
      promoLabel: promoRule?.label ?? null,
    };
  }, [items, appliedPromo, safeThreshold]);

  const updateItemQty = (id: string, delta: number) => {
    setCheckedOut(false);
    setItems((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const removeItem = (id: string) => {
    setCheckedOut(false);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const applyPromoCode = (rawCode: string) => {
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) {
      setPromoError('Enter KINETIKA10 or PRO20 to apply a discount.');
      return;
    }
    if (!PROMO_RULES[normalized]) {
      setPromoError(`Unknown code "${normalized}". Try KINETIKA10 or PRO20.`);
      return;
    }
    setAppliedPromo(normalized);
    setPromoDraft(normalized);
    setPromoError(null);
    setCheckedOut(false);
  };

  const clearPromo = () => {
    setAppliedPromo(null);
    setPromoDraft('');
    setPromoError(null);
  };

  const handleRestoreBag = () => {
    setItems(initialItems);
    setCheckedOut(false);
  };

  const handleCheckout = () => {
    if (items.length === 0) return;
    setCheckedOut(true);
    onCheckoutRef.current?.({
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      total: totals.total,
      promoCode: appliedPromo,
    });
  };

  return (
    <div
      className={`w-full max-w-[440px] rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-2xl ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      } ${className}`}
    >
      {/* Header */}
      <div className="mb-3 flex items-center justify-between border-b border-[#1E2230] pb-3">
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <div>
            <div className="text-[13px] font-semibold text-[#ECEEF2]">Cart Summary</div>
            <div className="font-mono text-[10.5px] tabular-nums text-[#636875]">
              {totals.itemCount} {totals.itemCount === 1 ? 'unit' : 'units'} staged
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRestoreBag}
          className="inline-flex items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
        >
          <RotateCcw className="h-2.5 w-2.5" strokeWidth={1.75} />
          <span>Reset</span>
        </button>
      </div>

      {/* Free Shipping Progress Meter */}
      <div className="mb-3.5 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3">
        <div className="mb-2 flex items-center justify-between gap-2 text-[11.5px]">
          <span className="flex items-center gap-1.5 text-[#9499A6]">
            <Truck
              className="h-3.5 w-3.5"
              style={{ color: totals.unlockedFreeShipping ? '#22C55E' : accentColor }}
              strokeWidth={1.75}
            />
            {totals.unlockedFreeShipping ? (
              <span className="font-medium text-[#22C55E]">Free express shipping unlocked</span>
            ) : (
              <span>
                Add{' '}
                <strong className="font-mono tabular-nums text-[#ECEEF2]">
                  {formatUsd(totals.remainingForFree)}
                </strong>{' '}
                for free shipping
              </span>
            )}
          </span>
          <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
            {Math.round(totals.shippingProgress)}%
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#161922]">
          <div
            className="h-full rounded-full transition-[width,background-color] duration-300"
            style={{
              width: `${totals.shippingProgress}%`,
              backgroundColor: totals.unlockedFreeShipping ? '#22C55E' : accentColor,
            }}
          />
        </div>
      </div>

      {/* Items List */}
      {items.length === 0 ? (
        <div className="mb-4 flex flex-col items-center justify-center rounded-lg border border-dashed border-[#2A2F40] bg-[#0A0B0E] py-8 text-center">
          <ShoppingBag className="h-6 w-6 text-[#636875]" strokeWidth={1.5} />
          <p className="mt-2 text-[12.5px] font-medium text-[#ECEEF2]">Your bag is empty</p>
          <p className="mt-0.5 text-[11px] text-[#636875]">Restore sample hardware to continue.</p>
          <button
            type="button"
            onClick={handleRestoreBag}
            className="mt-3 rounded-md border border-[#2A2F40] bg-[#161922] px-3 py-1.5 font-mono text-[11px] text-[#ECEEF2] hover:border-[#3B82F6]/60 cursor-pointer"
          >
            Restore Sample Bag
          </button>
        </div>
      ) : (
        <div className="mb-3.5 space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex items-center justify-between gap-3 rounded-lg border border-[#1E2230] bg-[#161922] ${
                compact ? 'p-2' : 'p-2.5'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <ProductGlyph kind={item.glyph} accentColor={accentColor} />
                <div className="min-w-0">
                  <div className="truncate text-[12.5px] font-medium text-[#ECEEF2]">
                    {item.name}
                  </div>
                  <div className="truncate font-mono text-[10.5px] text-[#636875]">
                    {item.variant}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <div className="flex items-center rounded border border-[#2A2F40] bg-[#0F1117]">
                  <button
                    type="button"
                    aria-label={`Decrease ${item.name} quantity`}
                    onClick={() => updateItemQty(item.id, -1)}
                    className="flex h-6 w-6 items-center justify-center text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                  >
                    <Minus className="h-3 w-3" strokeWidth={1.75} />
                  </button>
                  <span className="w-6 text-center font-mono text-[11.5px] tabular-nums text-[#ECEEF2]">
                    {item.qty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${item.name} quantity`}
                    onClick={() => updateItemQty(item.id, 1)}
                    className="flex h-6 w-6 items-center justify-center text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" strokeWidth={1.75} />
                  </button>
                </div>

                <div className="w-[58px] text-right font-mono text-[12px] font-medium tabular-nums text-[#ECEEF2]">
                  {formatUsd(item.unitPrice * item.qty)}
                </div>

                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => removeItem(item.id)}
                  className="flex h-6 w-6 items-center justify-center rounded text-[#636875] transition-colors hover:bg-[#0F1117] hover:text-[#EF4444] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Promo Code Input */}
      {showPromoInput && (
        <div className="mb-3.5 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Tag
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#636875]"
                strokeWidth={1.6}
              />
              <input
                type="text"
                value={promoDraft}
                onChange={(e) => {
                  setPromoDraft(e.target.value.toUpperCase());
                  setPromoError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    applyPromoCode(promoDraft);
                  }
                }}
                placeholder="Promo code (KINETIKA10)"
                className="h-8 w-full rounded-md border border-[#2A2F40] bg-[#161922] pr-2 pl-8 font-mono text-[11.5px] uppercase text-[#ECEEF2] outline-none transition-colors focus:border-[#3B82F6]"
              />
            </div>
            <button
              type="button"
              onClick={() => applyPromoCode(promoDraft)}
              className="h-8 rounded-md border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
            >
              Apply
            </button>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              {Object.keys(PROMO_RULES).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => applyPromoCode(code)}
                  className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-0.5 font-mono text-[9.5px] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                >
                  {code}
                </button>
              ))}
            </div>

            {appliedPromo && (
              <span className="inline-flex items-center gap-1 rounded border border-[#22C55E]/40 bg-[#22C55E]/10 px-2 py-0.5 font-mono text-[10px] text-[#22C55E]">
                <span>{appliedPromo}</span>
                <button
                  type="button"
                  aria-label="Remove promo code"
                  onClick={clearPromo}
                  className="hover:text-white cursor-pointer"
                >
                  <X className="h-2.5 w-2.5" strokeWidth={2} />
                </button>
              </span>
            )}
          </div>

          {promoError && (
            <p className="mt-1.5 font-mono text-[10.5px] text-[#EF4444]">{promoError}</p>
          )}
        </div>
      )}

      {/* Totals & CTA */}
      <div className="space-y-1.5 border-t border-[#1E2230] pt-3 font-mono text-[11.5px] tabular-nums">
        <div className="flex items-center justify-between text-[#9499A6]">
          <span>Subtotal</span>
          <span className="text-[#ECEEF2]">{formatUsd(totals.subtotal)}</span>
        </div>
        {totals.discount > 0 && (
          <div className="flex items-center justify-between text-[#22C55E]">
            <span>Promo ({totals.promoLabel})</span>
            <span>-{formatUsd(totals.discount)}</span>
          </div>
        )}
        <div className="flex items-center justify-between text-[#9499A6]">
          <span>Express Shipping</span>
          <span className={totals.shipping === 0 ? 'text-[#22C55E]' : 'text-[#ECEEF2]'}>
            {totals.shipping === 0 ? 'FREE' : formatUsd(totals.shipping)}
          </span>
        </div>
        <div className="flex items-baseline justify-between border-t border-[#1E2230] pt-2 text-[13px]">
          <span className="font-sans font-semibold text-[#ECEEF2]">Estimated Total</span>
          <span className="text-[16px] font-semibold text-[#ECEEF2]">
            {formatUsd(totals.total)}
          </span>
        </div>
      </div>

      <button
        type="button"
        disabled={items.length === 0}
        onClick={handleCheckout}
        className="mt-3.5 flex h-10 w-full items-center justify-center gap-2 rounded-md text-[12.5px] font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        style={{ backgroundColor: checkedOut ? '#22C55E' : accentColor }}
      >
        {checkedOut ? (
          <>
            <Check className="h-4 w-4" strokeWidth={2} />
            <span className="font-mono">Order Staged · {formatUsd(totals.total)}</span>
          </>
        ) : (
          <span>Proceed to Checkout</span>
        )}
      </button>
    </div>
  );
};
