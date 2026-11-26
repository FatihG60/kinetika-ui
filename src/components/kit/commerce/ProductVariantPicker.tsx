import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Cpu, HardDrive, PackageCheck, Shield } from 'lucide-react';

export type HardwareFinish = 'obsidian' | 'titanium' | 'cobalt' | 'carbon';
export type StorageCapacity = '256gb' | '512gb' | '1tb' | '2tb';

export interface ProductVariantPickerProps {
  /** Initial anodized chassis finish */
  defaultFinish?: HardwareFinish;
  /** Initial internal NVMe storage tier */
  defaultCapacity?: StorageCapacity;
  /** Base chassis price in USD before finish and storage upgrades */
  basePrice?: number;
  /** Renders subtle architectural grid behind the hardware schematic */
  showSchematicGrid?: boolean;
  /** Primary accent hex color for LED status indicators and active selection borders */
  accentColor?: string;
  /** Optional callback fired when user stages the configured SKU */
  onAddToOrder?: (config: {
    sku: string;
    finish: HardwareFinish;
    capacity: StorageCapacity;
    total: number;
  }) => void;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

interface FinishSpec {
  id: HardwareFinish;
  label: string;
  alloy: string;
  delta: number;
  bodyTop: string;
  bodyBottom: string;
  bezel: string;
  swatchHex: string;
  skuPart: string;
}

interface CapacitySpec {
  id: StorageCapacity;
  label: string;
  delta: number;
  bays: number;
  skuPart: string;
  stockState: 'in-stock' | 'low-stock' | 'built-to-order';
  stockLabel: string;
}

const FINISHES: FinishSpec[] = [
  {
    id: 'obsidian',
    label: 'Obsidian Matte',
    alloy: 'Bead-Blasted 6061 Aluminum',
    delta: 0,
    bodyTop: '#242936',
    bodyBottom: '#141720',
    bezel: '#3A4154',
    swatchHex: '#1C202B',
    skuPart: 'OBS',
  },
  {
    id: 'titanium',
    label: 'Titanium Silver',
    alloy: 'Grade-5 Brushed Titanium',
    delta: 60,
    bodyTop: '#8C94A6',
    bodyBottom: '#4E5566',
    bezel: '#B8C0D0',
    swatchHex: '#8C94A6',
    skuPart: 'TIT',
  },
  {
    id: 'cobalt',
    label: 'Cobalt Anodized',
    alloy: 'Hard-Coat Type III Cobalt',
    delta: 45,
    bodyTop: '#25447A',
    bodyBottom: '#142648',
    bezel: '#3B82F6',
    swatchHex: '#2B5399',
    skuPart: 'COB',
  },
  {
    id: 'carbon',
    label: 'Graphite Carbon',
    alloy: 'DLC Forged Composite',
    delta: 90,
    bodyTop: '#1A1D24',
    bodyBottom: '#0C0E12',
    bezel: '#2A2F40',
    swatchHex: '#12141A',
    skuPart: 'CRB',
  },
];

const CAPACITIES: CapacitySpec[] = [
  {
    id: '256gb',
    label: '256 GB',
    delta: 0,
    bays: 1,
    skuPart: '256G',
    stockState: 'in-stock',
    stockLabel: 'In Stock · Ships Today',
  },
  {
    id: '512gb',
    label: '512 GB',
    delta: 150,
    bays: 2,
    skuPart: '512G',
    stockState: 'in-stock',
    stockLabel: 'In Stock · Ships Today',
  },
  {
    id: '1tb',
    label: '1 TB',
    delta: 350,
    bays: 3,
    skuPart: '1TB',
    stockState: 'low-stock',
    stockLabel: 'Low Stock · 3 Units Left',
  },
  {
    id: '2tb',
    label: '2 TB',
    delta: 700,
    bays: 4,
    skuPart: '2TB',
    stockState: 'built-to-order',
    stockLabel: 'Built to Order · 4 Days',
  },
];

const CARE_PLAN_FEE = 129;

export const ProductVariantPicker: React.FC<ProductVariantPickerProps> = ({
  defaultFinish = 'obsidian',
  defaultCapacity = '512gb',
  basePrice = 800,
  showSchematicGrid = true,
  accentColor = '#3B82F6',
  onAddToOrder,
  className = '',
}) => {
  const safeBase = Number.isFinite(basePrice) ? Math.max(200, basePrice) : 800;

  const [finish, setFinish] = useState<HardwareFinish>(defaultFinish);
  const [capacity, setCapacity] = useState<StorageCapacity>(defaultCapacity);
  const [includeCare, setIncludeCare] = useState<boolean>(false);
  const [reservedSku, setReservedSku] = useState<string | null>(null);

  const onAddToOrderRef = useRef(onAddToOrder);

  useEffect(() => {
    onAddToOrderRef.current = onAddToOrder;
  }, [onAddToOrder]);

  useEffect(() => {
    setFinish(defaultFinish);
  }, [defaultFinish]);

  useEffect(() => {
    setCapacity(defaultCapacity);
  }, [defaultCapacity]);

  const activeFinish = useMemo(
    () => FINISHES.find((f) => f.id === finish) ?? FINISHES[0],
    [finish]
  );

  const activeCapacity = useMemo(
    () => CAPACITIES.find((c) => c.id === capacity) ?? CAPACITIES[1],
    [capacity]
  );

  const pricing = useMemo(() => {
    const total =
      safeBase + activeFinish.delta + activeCapacity.delta + (includeCare ? CARE_PLAN_FEE : 0);
    const sku = `KNT-X1-${activeFinish.skuPart}-${activeCapacity.skuPart}`;
    return { total, sku };
  }, [safeBase, activeFinish, activeCapacity, includeCare]);

  const stockStyle =
    activeCapacity.stockState === 'in-stock'
      ? 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]'
      : activeCapacity.stockState === 'low-stock'
        ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]'
        : 'border-[#60A5FA]/40 bg-[#60A5FA]/10 text-[#60A5FA]';

  const handleReserve = () => {
    setReservedSku(pricing.sku);
    onAddToOrderRef.current?.({
      sku: pricing.sku,
      finish,
      capacity,
      total: pricing.total,
    });
  };

  return (
    <div
      className={`w-full max-w-[700px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 sm:p-5 text-[#ECEEF2] shadow-2xl ${className}`}
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] pb-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Cpu className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <div>
            <div className="text-[13.5px] font-semibold text-[#ECEEF2]">
              Kinetika Compute Dock X1
            </div>
            <div className="font-mono text-[10.5px] text-[#636875]">SKU {pricing.sku}</div>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] ${stockStyle}`}
        >
          <PackageCheck className="h-3 w-3" strokeWidth={1.75} />
          <span>{activeCapacity.stockLabel}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-[270px_1fr]">
        {/* Architectural SVG Hardware Preview */}
        <div className="flex flex-col justify-between rounded-xl border border-[#1E2230] bg-[#0A0B0E] p-4">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-[#636875]">
            <span>CHASSIS ELEVATION</span>
            <span>{activeFinish.skuPart} / {activeCapacity.skuPart}</span>
          </div>

          <div className="relative flex flex-1 items-center justify-center py-2">
            <svg
              viewBox="0 0 240 180"
              className="w-full max-w-[230px]"
              role="img"
              aria-label={`Kinetika Compute Dock X1 in ${activeFinish.label}`}
            >
              {/* Optional Architectural Grid */}
              {showSchematicGrid && (
                <g stroke="#1E2230" strokeWidth="0.75">
                  <line x1="20" y1="30" x2="220" y2="30" />
                  <line x1="20" y1="60" x2="220" y2="60" />
                  <line x1="20" y1="90" x2="220" y2="90" />
                  <line x1="20" y1="120" x2="220" y2="120" />
                  <line x1="20" y1="150" x2="220" y2="150" />
                  <line x1="40" y1="15" x2="40" y2="165" />
                  <line x1="80" y1="15" x2="80" y2="165" />
                  <line x1="120" y1="15" x2="120" y2="165" />
                  <line x1="160" y1="15" x2="160" y2="165" />
                  <line x1="200" y1="15" x2="200" y2="165" />
                </g>
              )}

              {/* Subtle Ground Shadow */}
              <ellipse cx="120" cy="146" rx="82" ry="9" fill="#000000" fillOpacity="0.45" />

              {/* Top Isometric Deck */}
              <polygon
                points="46,66 120,38 194,66 120,94"
                fill={activeFinish.bodyTop}
                stroke={activeFinish.bezel}
                strokeWidth="1.25"
              />

              {/* Left Front Chassis Face */}
              <polygon
                points="46,66 120,94 120,136 46,108"
                fill={activeFinish.bodyBottom}
                stroke={activeFinish.bezel}
                strokeWidth="1.25"
              />

              {/* Right Front Chassis Face */}
              <polygon
                points="120,94 194,66 194,108 120,136"
                fill={activeFinish.bodyTop}
                fillOpacity="0.78"
                stroke={activeFinish.bezel}
                strokeWidth="1.25"
              />

              {/* Top Machined Rotary Control Ring */}
              <ellipse
                cx="120"
                cy="65"
                rx="22"
                ry="11"
                fill="#0F1117"
                stroke={activeFinish.bezel}
                strokeWidth="1.2"
              />
              <ellipse
                cx="120"
                cy="63.5"
                rx="14"
                ry="6.8"
                fill={activeFinish.bodyTop}
                stroke={accentColor}
                strokeWidth="1"
              />

              {/* Front Status LED Strip */}
              <line
                x1="58"
                y1="91"
                x2="84"
                y2="101"
                stroke={accentColor}
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Storage NVMe Bay Status Bars (1..4 active bays) */}
              {[0, 1, 2, 3].map((bayIdx) => {
                const active = bayIdx < activeCapacity.bays;
                const x1 = 136 + bayIdx * 12;
                const y1 = 104 - bayIdx * 4.5;
                return (
                  <g key={`bay-${bayIdx}`}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x1}
                      y2={y1 + 13}
                      stroke={active ? accentColor : '#2A2F40'}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-2 border-t border-[#1E2230] pt-2.5 font-mono text-[10.5px]">
            <div className="text-[#ECEEF2]">{activeFinish.label}</div>
            <div className="text-[#636875]">{activeFinish.alloy}</div>
          </div>
        </div>

        {/* Configurator Controls */}
        <div className="flex flex-col justify-between space-y-4">
          {/* Finish Swatches */}
          <div>
            <div className="mb-2 flex items-center justify-between text-[11.5px]">
              <span className="font-medium text-[#9499A6]">Chassis Finish</span>
              <span className="font-mono text-[11px] tabular-nums text-[#ECEEF2]">
                {activeFinish.delta === 0 ? 'Included' : `+$${activeFinish.delta}`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {FINISHES.map((item) => {
                const selected = item.id === finish;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setFinish(item.id);
                      setReservedSku(null);
                    }}
                    className="flex items-center gap-2 rounded-lg border bg-[#161922] px-2.5 py-2 text-left transition-colors cursor-pointer"
                    style={{
                      borderColor: selected ? accentColor : '#2A2F40',
                    }}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                      style={{
                        background: `linear-gradient(135deg, ${item.bodyTop}, ${item.swatchHex})`,
                      }}
                    />
                    <span className="truncate font-mono text-[10.5px] text-[#ECEEF2]">
                      {item.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Storage Capacity Pills */}
          <div>
            <div className="mb-2 flex items-center justify-between text-[11.5px]">
              <span className="flex items-center gap-1.5 font-medium text-[#9499A6]">
                <HardDrive className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>NVMe Flash Array</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[#ECEEF2]">
                {activeCapacity.delta === 0 ? 'Base Tier' : `+$${activeCapacity.delta}`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CAPACITIES.map((cap) => {
                const selected = cap.id === capacity;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() => {
                      setCapacity(cap.id);
                      setReservedSku(null);
                    }}
                    className="flex flex-col items-start rounded-lg border bg-[#161922] px-2.5 py-2 text-left transition-colors cursor-pointer"
                    style={{
                      borderColor: selected ? accentColor : '#2A2F40',
                    }}
                  >
                    <span className="font-mono text-[12px] font-semibold text-[#ECEEF2]">
                      {cap.label}
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-[#9499A6]">
                      {cap.delta === 0 ? 'Base' : `+$${cap.delta}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Hardware Protection Toggle */}
          <button
            type="button"
            onClick={() => {
              setIncludeCare((c) => !c);
              setReservedSku(null);
            }}
            className="flex items-center justify-between rounded-lg border bg-[#161922] px-3 py-2.5 text-left transition-colors cursor-pointer"
            style={{ borderColor: includeCare ? accentColor : '#1E2230' }}
          >
            <div className="flex items-center gap-2.5">
              <Shield
                className="h-4 w-4 shrink-0"
                style={{ color: includeCare ? accentColor : '#636875' }}
                strokeWidth={1.75}
              />
              <div>
                <div className="text-[12px] font-medium text-[#ECEEF2]">
                  3-Year Hardware Express Replacement
                </div>
                <div className="font-mono text-[10px] text-[#636875]">
                  Zero-downtime advance swap SLA
                </div>
              </div>
            </div>
            <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#ECEEF2]">
              +${CARE_PLAN_FEE}
            </span>
          </button>

          {/* Price Summary & Reserve Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] pt-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
                Configured Total
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-[22px] font-semibold tabular-nums text-[#ECEEF2]">
                  ${pricing.total.toLocaleString('en-US')}
                </span>
                <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
                  (${safeBase} base)
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReserve}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-95 cursor-pointer"
              style={{ backgroundColor: reservedSku ? '#22C55E' : accentColor }}
            >
              {reservedSku ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2} />
                  <span className="font-mono">Staged {reservedSku}</span>
                </>
              ) : (
                <span>Add Configuration</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
