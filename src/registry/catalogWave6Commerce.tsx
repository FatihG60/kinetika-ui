import type { ComponentEntry } from '../types/studio';

import { CheckoutCardForm } from '../components/kit/commerce/CheckoutCardForm';
import { OrderBookDepth } from '../components/kit/commerce/OrderBookDepth';
import { CryptoTickerTape } from '../components/kit/commerce/CryptoTickerTape';
import {
  InvoiceLedgerCard,
  type InvoiceStatus,
} from '../components/kit/commerce/InvoiceLedgerCard';
import { CartDrawerMini } from '../components/kit/commerce/CartDrawerMini';
import {
  SubscriptionUsageMeter,
  type BillingCycle,
} from '../components/kit/commerce/SubscriptionUsageMeter';
import {
  CurrencyConverter,
  type CurrencyCode,
} from '../components/kit/commerce/CurrencyConverter';
import {
  ProductVariantPicker,
  type HardwareFinish,
  type StorageCapacity,
} from '../components/kit/commerce/ProductVariantPicker';

import CheckoutCardFormSource from '../components/kit/commerce/CheckoutCardForm.tsx?raw';
import OrderBookDepthSource from '../components/kit/commerce/OrderBookDepth.tsx?raw';
import CryptoTickerTapeSource from '../components/kit/commerce/CryptoTickerTape.tsx?raw';
import InvoiceLedgerCardSource from '../components/kit/commerce/InvoiceLedgerCard.tsx?raw';
import CartDrawerMiniSource from '../components/kit/commerce/CartDrawerMini.tsx?raw';
import SubscriptionUsageMeterSource from '../components/kit/commerce/SubscriptionUsageMeter.tsx?raw';
import CurrencyConverterSource from '../components/kit/commerce/CurrencyConverter.tsx?raw';
import ProductVariantPickerSource from '../components/kit/commerce/ProductVariantPicker.tsx?raw';

export const WAVE6_COMMERCE_CATALOG: ComponentEntry[] = [
  {
    id: 'checkout-card-form',
    name: 'CheckoutCardForm',
    category: 'commerce',
    family: 'Checkout & Payments',
    engine: 'css-3d',
    isNew: true,
    summary:
      'Interactive payment card form synchronized with a 3D tiltable card preview featuring BIN network detection, Luhn checksum verification, CVC flip animation, and deterministic authorization flow.',
    tags: ['checkout', 'payment', 'card', '3d-flip', 'luhn'],
    supportsReplay: true,
    defaults: {
      amount: 150,
      currency: 'USD',
      tilt3D: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'SaaS Checkout',
        values: {
          amount: 150,
          currency: 'USD',
          tilt3D: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Enterprise Hardware',
        values: {
          amount: 490,
          currency: 'EUR',
          tilt3D: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Flat Minimal',
        values: {
          amount: 40,
          currency: 'GBP',
          tilt3D: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'amount',
        label: 'Charge Amount',
        type: 'range',
        min: 10,
        max: 990,
        step: 10,
        unit: 'USD',
      },
      {
        key: 'currency',
        label: 'Currency',
        type: 'select',
        options: [
          { label: 'USD ($)', value: 'USD' },
          { label: 'EUR', value: 'EUR' },
          { label: 'GBP', value: 'GBP' },
        ],
      },
      { key: 'tilt3D', label: '3D Pointer Tilt', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'amount',
        type: 'number',
        defaultValue: '150',
        description: 'Charge total rendered on the submit button and authorization receipt.',
      },
      {
        name: 'currency',
        type: "'USD' | 'EUR' | 'GBP'",
        defaultValue: "'USD'",
        description: 'Currency prefix displayed beside the numeric charge amount.',
      },
      {
        name: 'tilt3D',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Enables pointer-tracked 3D card perspective tilt when reduced motion is off.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for focus states, vault badges, and CTA button.',
      },
      {
        name: 'merchantName',
        type: 'string',
        defaultValue: "'Kinetika Cloud'",
        description: 'Merchant label shown in the checkout header and final confirmation.',
      },
      {
        name: 'onAuthorize',
        type: '(payload: { brand: CardNetwork; last4: string; authCode: string; amount: number }) => void',
        defaultValue: 'undefined',
        description: 'Callback invoked once simulated tokenization and 3DS verification complete.',
      },
      {
        name: 'replayKey',
        type: 'number',
        defaultValue: '0',
        description: 'Incrementing key that resets authorization status back to the active form.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer checkout container.',
      },
    ],
    sourceCode: CheckoutCardFormSource,
    renderPreview: (props, replayKey) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <CheckoutCardForm
          amount={Number(props.amount ?? 150)}
          currency={(props.currency as 'USD' | 'EUR' | 'GBP') ?? 'USD'}
          tilt3D={Boolean(props.tilt3D ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
          replayKey={replayKey}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Focus Security Code to flip card · Try Visa, MC, or Amex test presets
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CheckoutCardForm\n  amount={${Number(props.amount ?? 150)}}\n  currency="${String(props.currency ?? 'USD')}"\n  tilt3D={${Boolean(props.tilt3D ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'order-book-depth',
    name: 'OrderBookDepth',
    category: 'commerce',
    family: 'Trading & Markets',
    engine: 'canvas',
    isNew: true,
    summary:
      'Level-2 order book and Canvas 2D cumulative depth histogram with simulated bid/ask tick updates, spread badge, hover crosshair telemetry, and clickable limit price pinning.',
    tags: ['orderbook', 'depth', 'canvas', 'trading', 'exchange'],
    supportsReplay: false,
    defaults: {
      symbol: 'BTC-USD',
      levels: 8,
      liveTicks: true,
      showChart: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Spot BTC Desk',
        values: {
          symbol: 'BTC-USD',
          levels: 8,
          liveTicks: true,
          showChart: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Deep ETH Liquidity',
        values: {
          symbol: 'ETH-USD',
          levels: 12,
          liveTicks: true,
          showChart: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Compact SOL Ladder',
        values: {
          symbol: 'SOL-USD',
          levels: 6,
          liveTicks: false,
          showChart: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'symbol',
        label: 'Market Pair',
        type: 'select',
        options: [
          { label: 'BTC-USD', value: 'BTC-USD' },
          { label: 'ETH-USD', value: 'ETH-USD' },
          { label: 'SOL-USD', value: 'SOL-USD' },
        ],
      },
      {
        key: 'levels',
        label: 'Depth Levels',
        type: 'range',
        min: 5,
        max: 12,
        step: 1,
        unit: 'lvls',
      },
      { key: 'liveTicks', label: 'Live Tick Stream', type: 'boolean' },
      { key: 'showChart', label: 'Show Depth Canvas', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'symbol',
        type: "'BTC-USD' | 'ETH-USD' | 'SOL-USD'",
        defaultValue: "'BTC-USD'",
        description: 'Active market pair setting reference mid-price, tick increment, and units.',
      },
      {
        name: 'levels',
        type: 'number',
        defaultValue: '8',
        description: 'Number of bid and ask price levels rendered per side (5 to 12).',
      },
      {
        name: 'liveTicks',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Streams deterministic simulated liquidity updates on a dt-clamped loop.',
      },
      {
        name: 'showChart',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Shows or hides the interactive Canvas 2D cumulative depth histogram.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Accent color for pinned price row outlines and header badge.',
      },
      {
        name: 'onSelectPrice',
        type: '(price: number, side: OrderBookSide) => void',
        defaultValue: 'undefined',
        description: 'Callback invoked when clicking a ladder level or canvas depth point.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer order book panel.',
      },
    ],
    sourceCode: OrderBookDepthSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <OrderBookDepth
          symbol={(props.symbol as 'BTC-USD' | 'ETH-USD' | 'SOL-USD') ?? 'BTC-USD'}
          levels={Number(props.levels ?? 8)}
          liveTicks={Boolean(props.liveTicks ?? true)}
          showChart={Boolean(props.showChart ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover depth canvas for crosshair · Click any row or curve level to pin limit price
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<OrderBookDepth\n  symbol="${String(props.symbol ?? 'BTC-USD')}"\n  levels={${Number(props.levels ?? 8)}}\n  liveTicks={${Boolean(props.liveTicks ?? true)}}\n  showChart={${Boolean(props.showChart ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'crypto-ticker-tape',
    name: 'CryptoTickerTape',
    category: 'commerce',
    family: 'Trading & Markets',
    engine: 'physics',
    isNew: true,
    summary:
      'Continuous dt-clamped marquee ticker strip featuring crisp SVG sparklines, tabular-nums delta pills, hover pause, and click-to-inspect 24h market breakdown.',
    tags: ['ticker', 'marquee', 'crypto', 'sparkline', 'quotes'],
    supportsReplay: false,
    defaults: {
      speedPx: 50,
      pauseOnHover: true,
      showSparklines: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Market Stream',
        values: {
          speedPx: 50,
          pauseOnHover: true,
          showSparklines: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'High-Velocity Tape',
        values: {
          speedPx: 90,
          pauseOnHover: true,
          showSparklines: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Minimal Quotes',
        values: {
          speedPx: 30,
          pauseOnHover: false,
          showSparklines: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'speedPx',
        label: 'Scroll Speed',
        type: 'range',
        min: 20,
        max: 120,
        step: 10,
        unit: 'px/s',
      },
      { key: 'pauseOnHover', label: 'Pause on Hover', type: 'boolean' },
      { key: 'showSparklines', label: 'Show Sparklines', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'speedPx',
        type: 'number',
        defaultValue: '50',
        description: 'Continuous horizontal drift velocity in pixels per second.',
      },
      {
        name: 'pauseOnHover',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Smoothly pauses marquee translation when pointer enters the strip.',
      },
      {
        name: 'showSparklines',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles inline SVG price sparklines inside each ticker pill.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Border highlight color for the actively inspected ticker pill.',
      },
      {
        name: 'assets',
        type: 'TickerAsset[]',
        defaultValue: 'DEFAULT_TICKER_ASSETS',
        description: 'Array of spot market quote objects with 24h range and series data.',
      },
      {
        name: 'onSelectAsset',
        type: '(asset: TickerAsset) => void',
        defaultValue: 'undefined',
        description: 'Callback invoked when clicking any ticker pill to inspect details.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer container.',
      },
    ],
    sourceCode: CryptoTickerTapeSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <CryptoTickerTape
          speedPx={Number(props.speedPx ?? 50)}
          pauseOnHover={Boolean(props.pauseOnHover ?? true)}
          showSparklines={Boolean(props.showSparklines ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover strip to pause · Click any ticker pill to inspect 24h high/low &amp; curve
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CryptoTickerTape\n  speedPx={${Number(props.speedPx ?? 50)}}\n  pauseOnHover={${Boolean(props.pauseOnHover ?? true)}}\n  showSparklines={${Boolean(props.showSparklines ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'invoice-ledger-card',
    name: 'InvoiceLedgerCard',
    category: 'commerce',
    family: 'Billing & Ledger',
    engine: 'physics',
    isNew: true,
    summary:
      'Itemized billing ledger with editable line-item quantities, live subtotal/discount/tax computation, interactive PAID/DUE/DRAFT stamp selector, and collapsible arithmetic breakdown.',
    tags: ['invoice', 'ledger', 'billing', 'tax', 'receipt'],
    supportsReplay: false,
    defaults: {
      status: 'DUE',
      taxRatePct: 8,
      discountPct: 5,
      showBreakdown: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Open Enterprise Invoice',
        values: {
          status: 'DUE',
          taxRatePct: 8,
          discountPct: 5,
          showBreakdown: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Settled VAT Receipt',
        values: {
          status: 'PAID',
          taxRatePct: 20,
          discountPct: 10,
          showBreakdown: true,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Clean Draft Estimate',
        values: {
          status: 'DRAFT',
          taxRatePct: 0,
          discountPct: 0,
          showBreakdown: false,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'status',
        label: 'Ledger Status',
        type: 'select',
        options: [
          { label: 'DUE', value: 'DUE' },
          { label: 'PAID', value: 'PAID' },
          { label: 'DRAFT', value: 'DRAFT' },
        ],
      },
      {
        key: 'taxRatePct',
        label: 'Tax Rate',
        type: 'range',
        min: 0,
        max: 25,
        step: 1,
        unit: '%',
      },
      {
        key: 'discountPct',
        label: 'Discount',
        type: 'range',
        min: 0,
        max: 30,
        step: 5,
        unit: '%',
      },
      { key: 'showBreakdown', label: 'Show Breakdown', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'status',
        type: "'PAID' | 'DUE' | 'DRAFT'",
        defaultValue: "'DUE'",
        description: 'Document settlement stamp displayed in the header badge.',
      },
      {
        name: 'taxRatePct',
        type: 'number',
        defaultValue: '8',
        description: 'Percentage tax applied to the discounted taxable subtotal.',
      },
      {
        name: 'discountPct',
        type: 'number',
        defaultValue: '5',
        description: 'Percentage discount deducted from the line-item subtotal.',
      },
      {
        name: 'showBreakdown',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Controls initial visibility of the subtotal/discount/tax breakdown.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for the active status tab and balance readout.',
      },
      {
        name: 'invoiceNumber',
        type: 'string',
        defaultValue: "'INV-2026-0841'",
        description: 'Unique invoice reference printed at the top of the ledger.',
      },
      {
        name: 'items',
        type: 'InvoiceLineItem[]',
        defaultValue: 'DEFAULT_INVOICE_ITEMS',
        description: 'Editable list of SKU descriptions, quantities, and unit prices.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer ledger card.',
      },
    ],
    sourceCode: InvoiceLedgerCardSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <InvoiceLedgerCard
          status={(props.status as InvoiceStatus) ?? 'DUE'}
          taxRatePct={Number(props.taxRatePct ?? 8)}
          discountPct={Number(props.discountPct ?? 5)}
          showBreakdown={Boolean(props.showBreakdown ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Adjust line-item quantities inline · Toggle PAID/DUE/DRAFT status stamp
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<InvoiceLedgerCard\n  status="${String(props.status ?? 'DUE')}"\n  taxRatePct={${Number(props.taxRatePct ?? 8)}}\n  discountPct={${Number(props.discountPct ?? 5)}}\n  showBreakdown={${Boolean(props.showBreakdown ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'cart-drawer-mini',
    name: 'CartDrawerMini',
    category: 'commerce',
    family: 'Checkout & Payments',
    engine: 'physics',
    isNew: true,
    summary:
      'Interactive mini shopping bag with live free-shipping progress bar, item quantity steppers, promo code validation (KINETIKA10 / PRO20), row removal, and staged checkout total.',
    tags: ['cart', 'drawer', 'promo', 'ecommerce', 'checkout'],
    supportsReplay: false,
    defaults: {
      freeShippingThreshold: 150,
      showPromoInput: true,
      compact: false,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Standard Storefront Bag',
        values: {
          freeShippingThreshold: 150,
          showPromoInput: true,
          compact: false,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Low-Threshold Promo',
        values: {
          freeShippingThreshold: 100,
          showPromoInput: true,
          compact: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'Compact Express Drawer',
        values: {
          freeShippingThreshold: 250,
          showPromoInput: false,
          compact: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'freeShippingThreshold',
        label: 'Free Shipping Goal',
        type: 'range',
        min: 50,
        max: 300,
        step: 25,
        unit: 'USD',
      },
      { key: 'showPromoInput', label: 'Show Promo Input', type: 'boolean' },
      { key: 'compact', label: 'Compact Mode', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'freeShippingThreshold',
        type: 'number',
        defaultValue: '150',
        description: 'Subtotal amount required to unlock complimentary express shipping.',
      },
      {
        name: 'showPromoInput',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays promo input field and quick-apply KINETIKA10 / PRO20 chips.',
      },
      {
        name: 'compact',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Reduces vertical row spacing for tighter drawer viewports.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Primary highlight color for progress meter and checkout button.',
      },
      {
        name: 'initialItems',
        type: 'CartItem[]',
        defaultValue: 'DEFAULT_CART_ITEMS',
        description: 'Initial staged hardware items loaded into the mini drawer.',
      },
      {
        name: 'onCheckout',
        type: '(summary: { subtotal: number; discount: number; shipping: number; total: number; promoCode: string | null }) => void',
        defaultValue: 'undefined',
        description: 'Callback fired when user stages checkout with current order summary.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer cart panel.',
      },
    ],
    sourceCode: CartDrawerMiniSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <CartDrawerMini
          freeShippingThreshold={Number(props.freeShippingThreshold ?? 150)}
          showPromoInput={Boolean(props.showPromoInput ?? true)}
          compact={Boolean(props.compact ?? false)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Adjust quantities to unlock free shipping · Try KINETIKA10 or PRO20 promo codes
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CartDrawerMini\n  freeShippingThreshold={${Number(props.freeShippingThreshold ?? 150)}}\n  showPromoInput={${Boolean(props.showPromoInput ?? true)}}\n  compact={${Boolean(props.compact ?? false)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'subscription-usage-meter',
    name: 'SubscriptionUsageMeter',
    category: 'commerce',
    family: 'Billing & Ledger',
    engine: 'svg',
    isNew: true,
    summary:
      'SaaS metered quota dashboard with segmented SVG gauges, projected cycle-end markers, automatic overage surcharge calculations, traffic burst simulator, and monthly/annual billing toggle.',
    tags: ['usage', 'quota', 'saas', 'billing', 'svg-gauge'],
    supportsReplay: false,
    defaults: {
      billingCycle: 'monthly',
      cycleDayProgress: 65,
      showProjection: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Mid-Cycle Overage Watch',
        values: {
          billingCycle: 'monthly',
          cycleDayProgress: 65,
          showProjection: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'End-of-Month Peak',
        values: {
          billingCycle: 'monthly',
          cycleDayProgress: 85,
          showProjection: true,
          accentColor: '#F59E0B',
        },
      },
      {
        label: 'Annual Enterprise Clean',
        values: {
          billingCycle: 'annual',
          cycleDayProgress: 30,
          showProjection: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'billingCycle',
        label: 'Billing Cycle',
        type: 'select',
        options: [
          { label: 'Monthly', value: 'monthly' },
          { label: 'Annual (-20%)', value: 'annual' },
        ],
      },
      {
        key: 'cycleDayProgress',
        label: 'Cycle Elapsed',
        type: 'range',
        min: 10,
        max: 95,
        step: 5,
        unit: '%',
      },
      { key: 'showProjection', label: 'Show Cycle Projection', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'billingCycle',
        type: "'monthly' | 'annual'",
        defaultValue: "'monthly'",
        description: 'Active billing cadence adjusting base platform subscription fee.',
      },
      {
        name: 'cycleDayProgress',
        type: 'number',
        defaultValue: '65',
        description: 'Percentage of billing period elapsed used to project cycle-end consumption.',
      },
      {
        name: 'showProjection',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Renders projected cycle-end tick markers and ghosted forecast segments.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for healthy usage segments and estimated invoice total.',
      },
      {
        name: 'planName',
        type: 'string',
        defaultValue: "'Scale Telemetry'",
        description: 'Subscription tier title shown in the header.',
      },
      {
        name: 'metrics',
        type: 'UsageQuotaMetric[]',
        defaultValue: 'DEFAULT_USAGE_METRICS',
        description: 'Array of metered quota definitions with limit and overage pricing.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer meter panel.',
      },
    ],
    sourceCode: SubscriptionUsageMeterSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <SubscriptionUsageMeter
          billingCycle={(props.billingCycle as BillingCycle) ?? 'monthly'}
          cycleDayProgress={Number(props.cycleDayProgress ?? 65)}
          showProjection={Boolean(props.showProjection ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Click Simulate Traffic Burst to trigger overage alerts · Toggle Monthly/Annual cycle
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<SubscriptionUsageMeter\n  billingCycle="${String(props.billingCycle ?? 'monthly')}"\n  cycleDayProgress={${Number(props.cycleDayProgress ?? 65)}}\n  showProjection={${Boolean(props.showProjection ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'currency-converter',
    name: 'CurrencyConverter',
    category: 'commerce',
    family: 'Trading & Markets',
    engine: 'svg',
    isNew: true,
    summary:
      'Institutional FX desk converter supporting USD, EUR, GBP, JPY, TRY, and CHF with animated swap flip, hoverable 7-day SVG spot sparkline, inverse rate readout, and spread bps toggle.',
    tags: ['fx', 'currency', 'converter', 'sparkline', 'treasury'],
    supportsReplay: false,
    defaults: {
      baseCurrency: 'USD',
      quoteCurrency: 'EUR',
      spreadBps: 20,
      applySpread: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'USD / EUR Treasury Desk',
        values: {
          baseCurrency: 'USD',
          quoteCurrency: 'EUR',
          spreadBps: 20,
          applySpread: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Zero-Spread GBP / JPY',
        values: {
          baseCurrency: 'GBP',
          quoteCurrency: 'JPY',
          spreadBps: 0,
          applySpread: false,
          accentColor: '#22C55E',
        },
      },
      {
        label: 'EUR / TRY Corporate Hedge',
        values: {
          baseCurrency: 'EUR',
          quoteCurrency: 'TRY',
          spreadBps: 45,
          applySpread: true,
          accentColor: '#60A5FA',
        },
      },
    ],
    controls: [
      {
        key: 'baseCurrency',
        label: 'Base Currency',
        type: 'select',
        options: [
          { label: 'USD', value: 'USD' },
          { label: 'EUR', value: 'EUR' },
          { label: 'GBP', value: 'GBP' },
          { label: 'JPY', value: 'JPY' },
          { label: 'TRY', value: 'TRY' },
          { label: 'CHF', value: 'CHF' },
        ],
      },
      {
        key: 'quoteCurrency',
        label: 'Quote Currency',
        type: 'select',
        options: [
          { label: 'EUR', value: 'EUR' },
          { label: 'USD', value: 'USD' },
          { label: 'GBP', value: 'GBP' },
          { label: 'JPY', value: 'JPY' },
          { label: 'TRY', value: 'TRY' },
          { label: 'CHF', value: 'CHF' },
        ],
      },
      {
        key: 'spreadBps',
        label: 'Desk Spread',
        type: 'range',
        min: 0,
        max: 100,
        step: 5,
        unit: 'bps',
      },
      { key: 'applySpread', label: 'Apply Desk Spread', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'baseCurrency',
        type: "'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY' | 'CHF'",
        defaultValue: "'USD'",
        description: 'Source currency code sold in the FX conversion.',
      },
      {
        name: 'quoteCurrency',
        type: "'USD' | 'EUR' | 'GBP' | 'JPY' | 'TRY' | 'CHF'",
        defaultValue: "'EUR'",
        description: 'Target currency code received in the FX conversion.',
      },
      {
        name: 'spreadBps',
        type: 'number',
        defaultValue: '20',
        description: 'Desk execution markup in basis points (100 bps = 1.00%).',
      },
      {
        name: 'applySpread',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Toggles between desk execution rate and 0 bps interbank spot rate.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Highlight color for converted output figure and 7-day SVG sparkline.',
      },
      {
        name: 'defaultAmount',
        type: 'number',
        defaultValue: '1000',
        description: 'Initial base notional amount pre-filled in the input box.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer FX converter card.',
      },
    ],
    sourceCode: CurrencyConverterSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <CurrencyConverter
          baseCurrency={(props.baseCurrency as CurrencyCode) ?? 'USD'}
          quoteCurrency={(props.quoteCurrency as CurrencyCode) ?? 'EUR'}
          spreadBps={Number(props.spreadBps ?? 20)}
          applySpread={Boolean(props.applySpread ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Hover 7-day chart nodes for daily spot rates · Toggle spread bps or swap pair
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<CurrencyConverter\n  baseCurrency="${String(props.baseCurrency ?? 'USD')}"\n  quoteCurrency="${String(props.quoteCurrency ?? 'EUR')}"\n  spreadBps={${Number(props.spreadBps ?? 20)}}\n  applySpread={${Boolean(props.applySpread ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },

  {
    id: 'product-variant-picker',
    name: 'ProductVariantPicker',
    category: 'commerce',
    family: 'Checkout & Payments',
    engine: 'svg',
    isNew: true,
    summary:
      'Studio hardware configurator pairing an architectural isometric SVG device schematic with anodized finish swatches, NVMe capacity tiers, live price delta math, and SKU inventory badges.',
    tags: ['configurator', 'hardware', 'variants', 'sku', 'svg'],
    supportsReplay: false,
    defaults: {
      defaultFinish: 'obsidian',
      defaultCapacity: '512gb',
      basePrice: 800,
      showSchematicGrid: true,
      accentColor: '#3B82F6',
    },
    presets: [
      {
        label: 'Obsidian Studio Spec',
        values: {
          defaultFinish: 'obsidian',
          defaultCapacity: '512gb',
          basePrice: 800,
          showSchematicGrid: true,
          accentColor: '#3B82F6',
        },
      },
      {
        label: 'Cobalt Workstation',
        values: {
          defaultFinish: 'cobalt',
          defaultCapacity: '2tb',
          basePrice: 1200,
          showSchematicGrid: true,
          accentColor: '#60A5FA',
        },
      },
      {
        label: 'Titanium Compact',
        values: {
          defaultFinish: 'titanium',
          defaultCapacity: '256gb',
          basePrice: 650,
          showSchematicGrid: false,
          accentColor: '#22C55E',
        },
      },
    ],
    controls: [
      {
        key: 'defaultFinish',
        label: 'Default Finish',
        type: 'select',
        options: [
          { label: 'Obsidian Matte', value: 'obsidian' },
          { label: 'Titanium Silver', value: 'titanium' },
          { label: 'Cobalt Anodized', value: 'cobalt' },
          { label: 'Graphite Carbon', value: 'carbon' },
        ],
      },
      {
        key: 'defaultCapacity',
        label: 'Default Storage',
        type: 'select',
        options: [
          { label: '256 GB', value: '256gb' },
          { label: '512 GB', value: '512gb' },
          { label: '1 TB', value: '1tb' },
          { label: '2 TB', value: '2tb' },
        ],
      },
      {
        key: 'basePrice',
        label: 'Base Chassis Price',
        type: 'range',
        min: 500,
        max: 1500,
        step: 50,
        unit: 'USD',
      },
      { key: 'showSchematicGrid', label: 'Schematic Grid', type: 'boolean' },
      { key: 'accentColor', label: 'Accent Color', type: 'color' },
    ],
    propDocs: [
      {
        name: 'defaultFinish',
        type: "'obsidian' | 'titanium' | 'cobalt' | 'carbon'",
        defaultValue: "'obsidian'",
        description: 'Initially selected anodized chassis alloy finish.',
      },
      {
        name: 'defaultCapacity',
        type: "'256gb' | '512gb' | '1tb' | '2tb'",
        defaultValue: "'512gb'",
        description: 'Initially selected internal NVMe flash array capacity.',
      },
      {
        name: 'basePrice',
        type: 'number',
        defaultValue: '800',
        description: 'Base hardware chassis price in USD before finish and storage deltas.',
      },
      {
        name: 'showSchematicGrid',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Displays crisp CAD-style grid lines behind the isometric device SVG.',
      },
      {
        name: 'accentColor',
        type: 'string',
        defaultValue: "'#3B82F6'",
        description: 'Color for chassis status LED, storage bay indicators, and CTA button.',
      },
      {
        name: 'onAddToOrder',
        type: '(config: { sku: string; finish: HardwareFinish; capacity: StorageCapacity; total: number }) => void',
        defaultValue: 'undefined',
        description: 'Callback invoked when user stages the configured hardware SKU.',
      },
      {
        name: 'className',
        type: 'string',
        defaultValue: "''",
        description: 'Optional utility classes applied to the outer configurator card.',
      },
    ],
    sourceCode: ProductVariantPickerSource,
    renderPreview: (props) => (
      <div className="flex w-full flex-col items-center justify-center py-2">
        <ProductVariantPicker
          defaultFinish={(props.defaultFinish as HardwareFinish) ?? 'obsidian'}
          defaultCapacity={(props.defaultCapacity as StorageCapacity) ?? '512gb'}
          basePrice={Number(props.basePrice ?? 800)}
          showSchematicGrid={Boolean(props.showSchematicGrid ?? true)}
          accentColor={String(props.accentColor ?? '#3B82F6')}
        />
        <p className="mt-2.5 font-mono text-[10.5px] text-[#636875]">
          Switch finishes &amp; storage tiers to update chassis SVG, live SKU, and stock badge
        </p>
      </div>
    ),
    generateUsage: (props) =>
      `<ProductVariantPicker\n  defaultFinish="${String(props.defaultFinish ?? 'obsidian')}"\n  defaultCapacity="${String(props.defaultCapacity ?? '512gb')}"\n  basePrice={${Number(props.basePrice ?? 800)}}\n  showSchematicGrid={${Boolean(props.showSchematicGrid ?? true)}}\n  accentColor="${String(props.accentColor ?? '#3B82F6')}"\n/>`,
  },
];
