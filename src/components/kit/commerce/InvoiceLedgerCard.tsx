import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';

export type InvoiceStatus = 'PAID' | 'DUE' | 'DRAFT';

export interface InvoiceLineItem {
  id: string;
  description: string;
  sku: string;
  qty: number;
  unitPrice: number;
}

export interface InvoiceLedgerCardProps {
  /** Settlement status stamp rendered across the ledger header */
  status?: InvoiceStatus;
  /** Tax percentage applied after discount */
  taxRatePct?: number;
  /** Percentage discount deducted from subtotal */
  discountPct?: number;
  /** Expands detailed arithmetic breakdown and settlement instructions */
  showBreakdown?: boolean;
  /** Primary accent hex color for interactive focus and summary highlight */
  accentColor?: string;
  /** Document reference number */
  invoiceNumber?: string;
  /** Optional custom line items */
  items?: InvoiceLineItem[];
  /** Optional utility classes applied to the outer container */
  className?: string;
}

export const DEFAULT_INVOICE_ITEMS: InvoiceLineItem[] = [
  {
    id: 'line-compute',
    description: 'Dedicated Inference Cluster (H100 x 4)',
    sku: 'INF-400',
    qty: 2,
    unitPrice: 480,
  },
  {
    id: 'line-egress',
    description: 'Global Edge Telemetry Egress (TB)',
    sku: 'NET-120',
    qty: 5,
    unitPrice: 36,
  },
  {
    id: 'line-support',
    description: 'Enterprise SLA & Dedicated Slack Channel',
    sku: 'SLA-PRO',
    qty: 1,
    unitPrice: 250,
  },
];

const STATUS_STYLE: Record<InvoiceStatus, { border: string; bg: string; text: string }> = {
  PAID: {
    border: 'border-[#22C55E]/45',
    bg: 'bg-[#22C55E]/10',
    text: 'text-[#22C55E]',
  },
  DUE: {
    border: 'border-[#F59E0B]/45',
    bg: 'bg-[#F59E0B]/10',
    text: 'text-[#F59E0B]',
  },
  DRAFT: {
    border: 'border-[#636875]/50',
    bg: 'bg-[#161922]',
    text: 'text-[#9499A6]',
  },
};

function formatCurrency(val: number): string {
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const InvoiceLedgerCard: React.FC<InvoiceLedgerCardProps> = ({
  status = 'DUE',
  taxRatePct = 8,
  discountPct = 5,
  showBreakdown = true,
  accentColor = '#3B82F6',
  invoiceNumber = 'INV-2026-0841',
  items = DEFAULT_INVOICE_ITEMS,
  className = '',
}) => {
  const [activeStatus, setActiveStatus] = useState<InvoiceStatus>(status);
  const [rows, setRows] = useState<InvoiceLineItem[]>(items);
  const [breakdownOpen, setBreakdownOpen] = useState<boolean>(showBreakdown);

  useEffect(() => {
    setActiveStatus(status);
  }, [status]);

  useEffect(() => {
    setBreakdownOpen(showBreakdown);
  }, [showBreakdown]);

  useEffect(() => {
    setRows(items);
  }, [items]);

  const safeTax = Number.isFinite(taxRatePct) ? Math.max(0, Math.min(50, taxRatePct)) : 8;
  const safeDiscount = Number.isFinite(discountPct) ? Math.max(0, Math.min(60, discountPct)) : 5;

  const totals = useMemo(() => {
    const subtotal = rows.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
    const discountAmount = subtotal * (safeDiscount / 100);
    const taxableBase = Math.max(0, subtotal - discountAmount);
    const taxAmount = taxableBase * (safeTax / 100);
    const grandTotal = taxableBase + taxAmount;
    return { subtotal, discountAmount, taxableBase, taxAmount, grandTotal };
  }, [rows, safeDiscount, safeTax]);

  const updateQty = (id: string, nextQty: number) => {
    const clamped = Math.max(0, Math.min(99, Math.round(nextQty)));
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, qty: clamped } : row)));
  };

  const handleReset = () => {
    setRows(items);
  };

  const stamp = STATUS_STYLE[activeStatus];

  return (
    <div
      className={`w-full max-w-[680px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 sm:p-5 text-[#ECEEF2] shadow-2xl ${className}`}
    >
      {/* Header & Stamp */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#1E2230] pb-4">
        <div className="flex items-start gap-2.5">
          <span
            className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <FileText className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[13.5px] font-semibold text-[#ECEEF2]">
                {invoiceNumber}
              </span>
              <span
                className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] font-bold tracking-widest ${stamp.border} ${stamp.bg} ${stamp.text}`}
              >
                {activeStatus}
              </span>
            </div>
            <div className="mt-1 font-mono text-[11px] text-[#636875]">
              Billed to: Meridian Systems Inc. · Issued Nov 25, 2026
            </div>
          </div>
        </div>

        {/* Interactive Status Selector */}
        <div className="flex items-center gap-1 rounded-md border border-[#2A2F40] bg-[#0A0B0E] p-0.5">
          {(['PAID', 'DUE', 'DRAFT'] as InvoiceStatus[]).map((st) => {
            const active = activeStatus === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setActiveStatus(st)}
                className={`rounded px-2 py-1 font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                  active ? 'bg-[#161922] text-[#ECEEF2]' : 'text-[#636875] hover:text-[#9499A6]'
                }`}
                style={active ? { color: accentColor } : undefined}
              >
                {st}
              </button>
            );
          })}
        </div>
      </div>

      {/* Itemized Ledger Table */}
      <div className="overflow-x-auto rounded-lg border border-[#1E2230] bg-[#0A0B0E]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#1E2230] bg-[#161922] font-mono text-[10px] uppercase tracking-wider text-[#636875]">
              <th className="px-3 py-2 font-medium">Item / SKU</th>
              <th className="px-3 py-2 text-center font-medium">Qty</th>
              <th className="px-3 py-2 text-right font-medium">Unit</th>
              <th className="px-3 py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E2230]/70">
            {rows.map((row) => {
              const lineTotal = row.qty * row.unitPrice;
              return (
                <tr key={row.id} className="transition-colors hover:bg-[#161922]/40">
                  <td className="px-3 py-2.5">
                    <div className="text-[12.5px] font-medium text-[#ECEEF2]">{row.description}</div>
                    <div className="font-mono text-[10px] text-[#636875]">{row.sku}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="mx-auto flex w-fit items-center rounded border border-[#2A2F40] bg-[#161922]">
                      <button
                        type="button"
                        aria-label={`Decrease ${row.description} quantity`}
                        onClick={() => updateQty(row.id, row.qty - 1)}
                        className="flex h-6 w-6 items-center justify-center text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                      >
                        <Minus className="h-3 w-3" strokeWidth={1.75} />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        aria-label={`${row.description} quantity`}
                        value={row.qty}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          updateQty(row.id, Number.isFinite(parsed) ? parsed : 0);
                        }}
                        className="h-6 w-9 bg-transparent text-center font-mono text-[11.5px] tabular-nums text-[#ECEEF2] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        aria-label={`Increase ${row.description} quantity`}
                        onClick={() => updateQty(row.id, row.qty + 1)}
                        className="flex h-6 w-6 items-center justify-center text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" strokeWidth={1.75} />
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-[11.5px] tabular-nums text-[#9499A6]">
                    {formatCurrency(row.unitPrice)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-[12px] font-medium tabular-nums text-[#ECEEF2]">
                    {formatCurrency(lineTotal)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer Controls & Totals */}
      <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBreakdownOpen((b) => !b)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 py-1.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3B82F6]/60 cursor-pointer"
          >
            {breakdownOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.75} />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.75} />
            )}
            <span>{breakdownOpen ? 'Hide Breakdown' : 'Show Breakdown'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md border border-[#1E2230] bg-[#0A0B0E] px-2.5 py-1.5 font-mono text-[11px] text-[#9499A6] transition-colors hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
            <span>Reset Qty</span>
          </button>
        </div>

        <div className="w-full sm:w-[270px] rounded-lg border border-[#1E2230] bg-[#161922] p-3">
          {breakdownOpen && (
            <div className="mb-2.5 space-y-1.5 border-b border-[#2A2F40] pb-2.5 font-mono text-[11px] tabular-nums">
              <div className="flex items-center justify-between text-[#9499A6]">
                <span>Subtotal</span>
                <span className="text-[#ECEEF2]">{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-[#9499A6]">
                <span>Discount ({safeDiscount}%)</span>
                <span className="text-[#22C55E]">-{formatCurrency(totals.discountAmount)}</span>
              </div>
              <div className="flex items-center justify-between text-[#9499A6]">
                <span>Tax ({safeTax}%)</span>
                <span className="text-[#ECEEF2]">{formatCurrency(totals.taxAmount)}</span>
              </div>
            </div>
          )}

          <div className="flex items-baseline justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#9499A6]">
              {activeStatus === 'PAID' ? 'Total Settled' : 'Balance Due'}
            </span>
            <span
              className="font-mono text-[18px] font-semibold tabular-nums"
              style={{ color: activeStatus === 'PAID' ? '#22C55E' : accentColor }}
            >
              {formatCurrency(totals.grandTotal)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
