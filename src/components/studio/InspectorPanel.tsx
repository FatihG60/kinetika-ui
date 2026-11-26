import React, { useMemo, useState } from 'react';
import { Check, Copy, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { ComponentEntry, ControlDef } from '../../types/studio';

interface InspectorPanelProps {
  entry: ComponentEntry;
  propsState: Record<string, unknown>;
  onChangeProp: (key: string, value: unknown) => void;
  onApplyPreset: (values: Record<string, unknown>) => void;
  onReset: () => void;
}

const SWATCH_COLORS = ['#3B82F6', '#60A5FA', '#ECEEF2', '#22C55E', '#636875'];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  entry,
  propsState,
  onChangeProp,
  onApplyPreset,
  onReset,
}) => {
  const [copiedUsage, setCopiedUsage] = useState<boolean>(false);

  const isPresetActive = (values: Record<string, unknown>) =>
    Object.entries(values).every(([k, v]) => propsState[k] === v);

  const modifiedKeys = useMemo(() => {
    const changed = new Set<string>();
    for (const ctrl of entry.controls) {
      if (propsState[ctrl.key] !== entry.defaults[ctrl.key]) {
        changed.add(ctrl.key);
      }
    }
    return changed;
  }, [entry.controls, entry.defaults, propsState]);

  const modifiedCount = modifiedKeys.size;

  const handleCopyUsage = async () => {
    try {
      await navigator.clipboard.writeText(entry.generateUsage(propsState));
      setCopiedUsage(true);
      window.setTimeout(() => setCopiedUsage(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  const renderControl = (ctrl: ControlDef) => {
    const val = propsState[ctrl.key];
    const isModified = modifiedKeys.has(ctrl.key);

    if (ctrl.type === 'range') {
      const rawNum = typeof val === 'number' ? val : Number(entry.defaults[ctrl.key] ?? ctrl.min);
      const numVal = Number.isFinite(rawNum) ? rawNum : ctrl.min;
      const span = Math.max(1e-6, ctrl.max - ctrl.min);
      const pct = Math.max(0, Math.min(100, ((numVal - ctrl.min) / span) * 100));
      const formatted = Number.isInteger(ctrl.step) ? String(numVal) : numVal.toFixed(2);
      return (
        <div key={ctrl.key} className="space-y-1.5">
          <div className="flex items-center justify-between text-[12px]">
            <label htmlFor={`ctrl-${ctrl.key}`} className="flex items-center gap-1.5 text-[#9499A6]">
              <span>{ctrl.label}</span>
              {isModified && (
                <span
                  aria-label="Modified from default"
                  className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]"
                />
              )}
            </label>
            <span className="font-mono text-[11px] tabular-nums text-[#ECEEF2]">
              {formatted}
              {ctrl.unit ? ` ${ctrl.unit}` : ''}
            </span>
          </div>
          <input
            id={`ctrl-${ctrl.key}`}
            type="range"
            className="studio-range w-full"
            style={{ '--range-pct': `${pct.toFixed(1)}%` } as React.CSSProperties}
            min={ctrl.min}
            max={ctrl.max}
            step={ctrl.step}
            value={numVal}
            onChange={(e) => onChangeProp(ctrl.key, Number(e.target.value))}
          />
        </div>
      );
    }

    if (ctrl.type === 'boolean') {
      const checked = Boolean(val);
      return (
        <div key={ctrl.key} className="flex items-center justify-between py-0.5">
          <span className="flex items-center gap-1.5 text-[12px] text-[#9499A6]">
            <span>{ctrl.label}</span>
            {isModified && (
              <span
                aria-label="Modified from default"
                className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]"
              />
            )}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={ctrl.label}
            onClick={() => onChangeProp(ctrl.key, !checked)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              checked
                ? 'border-[#3B82F6] bg-[#3B82F6]'
                : 'border-[#2A2F40] bg-[#161922]'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-[#ECEEF2] transition-transform ${
                checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
              }`}
            />
          </button>
        </div>
      );
    }

    if (ctrl.type === 'select') {
      const strVal = String(val ?? entry.defaults[ctrl.key] ?? '');
      return (
        <div key={ctrl.key} className="space-y-1.5">
          <label
            htmlFor={`ctrl-${ctrl.key}`}
            className="flex items-center gap-1.5 text-[12px] text-[#9499A6]"
          >
            <span>{ctrl.label}</span>
            {isModified && (
              <span
                aria-label="Modified from default"
                className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]"
              />
            )}
          </label>
          <select
            id={`ctrl-${ctrl.key}`}
            value={strVal}
            onChange={(e) => onChangeProp(ctrl.key, e.target.value)}
            className="h-8 w-full rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[12px] text-[#ECEEF2] outline-none transition-colors focus:border-[#3B82F6]"
          >
            {ctrl.options.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#161922] text-[#ECEEF2]">
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (ctrl.type === 'color') {
      const colorVal = String(val ?? entry.defaults[ctrl.key] ?? '#3B82F6');
      return (
        <div key={ctrl.key} className="space-y-1.5">
          <div className="flex items-center justify-between text-[12px]">
            <span className="flex items-center gap-1.5 text-[#9499A6]">
              <span>{ctrl.label}</span>
              {isModified && (
                <span
                  aria-label="Modified from default"
                  className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]"
                />
              )}
            </span>
            <span className="font-mono text-[11px] uppercase text-[#ECEEF2]">{colorVal}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="relative flex h-7 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded border border-[#2A2F40] bg-[#161922]">
              <input
                type="color"
                aria-label={ctrl.label}
                value={colorVal}
                onChange={(e) => onChangeProp(ctrl.key, e.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
              <span
                className="h-4 w-6 rounded-sm"
                style={{ backgroundColor: colorVal }}
              />
            </label>
            <div className="flex items-center gap-1.5">
              {SWATCH_COLORS.map((swatch) => (
                <button
                  key={`${ctrl.key}-${swatch}`}
                  type="button"
                  aria-label={`Set ${ctrl.label} to ${swatch}`}
                  onClick={() => onChangeProp(ctrl.key, swatch)}
                  className={`h-5 w-5 rounded border transition-transform hover:scale-110 cursor-pointer ${
                    colorVal.toUpperCase() === swatch.toUpperCase()
                      ? 'border-[#ECEEF2]'
                      : 'border-[#2A2F40]'
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>
        </div>
      );
    }

    // Text control
    const textVal = String(val ?? entry.defaults[ctrl.key] ?? '');
    return (
      <div key={ctrl.key} className="space-y-1.5">
        <label
          htmlFor={`ctrl-${ctrl.key}`}
          className="flex items-center gap-1.5 text-[12px] text-[#9499A6]"
        >
          <span>{ctrl.label}</span>
          {isModified && (
            <span
              aria-label="Modified from default"
              className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]"
            />
          )}
        </label>
        <input
          id={`ctrl-${ctrl.key}`}
          type="text"
          value={textVal}
          placeholder={ctrl.placeholder}
          onChange={(e) => onChangeProp(ctrl.key, e.target.value)}
          className="h-8 w-full rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 text-[12px] text-[#ECEEF2] outline-none transition-colors focus:border-[#3B82F6]"
        />
      </div>
    );
  };

  return (
    <aside className="flex w-full md:w-[256px] lg:w-[288px] shrink-0 flex-col border-t md:border-t-0 md:border-l border-[#1E2230] bg-[#0F1117] select-none">
      {/* Inspector Header */}
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#1E2230] px-4">
        <div className="flex items-center gap-2 text-[12px] font-medium text-[#ECEEF2]">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.75} />
          <span>Inspector</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1.5 rounded px-1.5 py-1 text-[11px] text-[#9499A6] transition-colors hover:bg-[#1C202B] hover:text-[#ECEEF2] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
          <span>Reset</span>
          {modifiedCount > 0 && (
            <span className="rounded bg-[#3B82F6]/20 px-1 py-[0.5px] font-mono text-[10px] tabular-nums text-[#60A5FA]">
              {modifiedCount}
            </span>
          )}
        </button>
      </div>

      {/* Controls Stack */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {entry.presets.length > 0 && (
          <div className="space-y-2 border-b border-[#1E2230] pb-4">
            <div className="text-[11px] font-medium text-[#636875]">Presets</div>
            <div className="flex flex-wrap gap-1.5">
              {entry.presets.map((preset) => {
                const active = isPresetActive(preset.values);
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onApplyPreset(preset.values)}
                    className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#3B82F6] bg-[#192338] text-[#ECEEF2]'
                        : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:bg-[#1C202B] hover:text-[#ECEEF2]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-4">{entry.controls.map(renderControl)}</div>
      </div>

      {/* Footer Quick Usage Copy */}
      <div className="shrink-0 border-t border-[#1E2230] p-3">
        <button
          type="button"
          onClick={handleCopyUsage}
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] text-[11.5px] font-medium text-[#ECEEF2] transition-colors hover:border-[#363C50] hover:bg-[#1C202B] cursor-pointer"
        >
          {copiedUsage ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.75} />
              <span>Copied Usage JSX</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.5} />
              <span>Copy Usage JSX</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
