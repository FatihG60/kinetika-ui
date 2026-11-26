import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Plus,
  Shield,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';

export interface EnvVariable {
  id: string;
  key: string;
  value: string;
  isSecret: boolean;
}

export type EnvValidationCode = 'VALID' | 'EMPTY_VALUE' | 'INVALID_KEY' | 'DUPLICATE_KEY';

export interface EnvVaultEditorProps {
  /** Initial / controlled environment entries */
  initialVars?: EnvVariable[];
  /** Mask secret values by default */
  defaultMasked?: boolean;
  /** Default view mode between structured Form rows and Raw .env text */
  defaultView?: 'form' | 'raw';
  /** Allow adding and deleting environment variable rows */
  allowAddRemove?: boolean;
  /** Accent color for active toggles and focus rings */
  accentColor?: string;
  /** Optional outer utility classes */
  className?: string;
}

export const DEFAULT_ENV_VARS: EnvVariable[] = [
  { id: 'env-1', key: 'NODE_ENV', value: 'staging', isSecret: false },
  { id: 'env-2', key: 'PORT', value: '8080', isSecret: false },
  {
    id: 'env-3',
    key: 'DATABASE_URL',
    value: 'postgres://app:local_demo_pw@127.0.0.1:5432/kinetika_dev',
    isSecret: true,
  },
  {
    id: 'env-4',
    key: 'SIGNING_KEY_DEMO',
    value: 'demo_hmac_signing_key_local_01',
    isSecret: true,
  },
  { id: 'env-5', key: 'WEBHOOK_SECRET', value: '', isSecret: true },
];

const SECRET_KEY_PATTERN = /(KEY|SECRET|TOKEN|PASS|PWD|AUTH|CREDENTIAL|DATABASE_URL|DSN)/i;
const VALID_KEY_PATTERN = /^[A-Z_][A-Z0-9_]*$/;

function detectSecretKey(key: string): boolean {
  return SECRET_KEY_PATTERN.test(key);
}

function serializeEnvRows(rows: EnvVariable[]): string {
  return rows
    .map((row) => {
      const needsQuotes = /[\s#"']/.test(row.value);
      const val = needsQuotes ? `"${row.value.replace(/"/g, '\\"')}"` : row.value;
      return `${row.key}=${val}`;
    })
    .join('\n');
}

function parseRawEnv(raw: string, previousRows: EnvVariable[]): EnvVariable[] {
  const prevSecretByKey = new Map<string, boolean>();
  for (const r of previousRows) {
    prevSecretByKey.set(r.key, r.isSecret);
  }

  const lines = raw.split(/\r?\n/);
  const parsed: EnvVariable[] = [];
  let rowIndex = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    const key = (eqIdx === -1 ? trimmed : trimmed.slice(0, eqIdx)).trim();
    let value = eqIdx === -1 ? '' : trimmed.slice(eqIdx + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }

    rowIndex += 1;
    parsed.push({
      id: `raw-${rowIndex}`,
      key,
      value,
      isSecret: prevSecretByKey.get(key) ?? detectSecretKey(key),
    });
  }

  return parsed;
}

function maskValue(value: string): string {
  if (!value) return '';
  if (value.length <= 6) return '********';
  return `${value.slice(0, 4)}********${value.slice(-2)}`;
}

export const EnvVaultEditor: React.FC<EnvVaultEditorProps> = ({
  initialVars = DEFAULT_ENV_VARS,
  defaultMasked = true,
  defaultView = 'form',
  allowAddRemove = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const [rows, setRows] = useState<EnvVariable[]>(initialVars);
  const [rawText, setRawText] = useState<string>(() => serializeEnvRows(initialVars));
  const [viewMode, setViewMode] = useState<'form' | 'raw'>(defaultView);
  const [globalMasked, setGlobalMasked] = useState<boolean>(defaultMasked);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedMasked, setCopiedMasked] = useState<boolean>(false);

  const nextIdRef = useRef<number>(initialVars.length + 1);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setGlobalMasked(defaultMasked);
    if (defaultMasked) {
      setRevealedIds({});
    }
  }, [defaultMasked]);

  useEffect(() => {
    setViewMode(defaultView);
  }, [defaultView]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const validationMap = useMemo(() => {
    const keyCounts = new Map<string, number>();
    for (const r of rows) {
      const k = r.key.trim();
      if (k) keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1);
    }

    const map = new Map<string, EnvValidationCode>();
    for (const r of rows) {
      const k = r.key.trim();
      if (!k || !VALID_KEY_PATTERN.test(k)) {
        map.set(r.id, 'INVALID_KEY');
      } else if ((keyCounts.get(k) ?? 0) > 1) {
        map.set(r.id, 'DUPLICATE_KEY');
      } else if (r.value.trim().length === 0) {
        map.set(r.id, 'EMPTY_VALUE');
      } else {
        map.set(r.id, 'VALID');
      }
    }
    return map;
  }, [rows]);

  const summaryCounts = useMemo(() => {
    let valid = 0;
    let issues = 0;
    validationMap.forEach((code) => {
      if (code === 'VALID') valid += 1;
      else issues += 1;
    });
    return { valid, issues };
  }, [validationMap]);

  const syncFromForm = useCallback((nextRows: EnvVariable[]) => {
    setRows(nextRows);
    setRawText(serializeEnvRows(nextRows));
  }, []);

  const handleUpdateRow = useCallback(
    (id: string, patch: Partial<EnvVariable>) => {
      const next = rows.map((r) => {
        if (r.id !== id) return r;
        const merged = { ...r, ...patch };
        if (patch.key !== undefined && patch.isSecret === undefined) {
          merged.isSecret = detectSecretKey(patch.key);
        }
        return merged;
      });
      syncFromForm(next);
    },
    [rows, syncFromForm],
  );

  const handleAddRow = useCallback(() => {
    if (!allowAddRemove) return;
    const idNum = nextIdRef.current;
    nextIdRef.current += 1;
    const next = [
      ...rows,
      {
        id: `env-added-${idNum}`,
        key: `APP_FEATURE_FLAG_${idNum}`,
        value: 'enabled',
        isSecret: false,
      },
    ];
    syncFromForm(next);
  }, [allowAddRemove, rows, syncFromForm]);

  const handleRemoveRow = useCallback(
    (id: string) => {
      if (!allowAddRemove) return;
      syncFromForm(rows.filter((r) => r.id !== id));
    },
    [allowAddRemove, rows, syncFromForm],
  );

  const handleRawChange = useCallback(
    (text: string) => {
      setRawText(text);
      setRows((prev) => parseRawEnv(text, prev));
    },
    [],
  );

  const handleCopyMaskedExport = useCallback(async () => {
    const maskedLines = rows.map((r) => {
      const k = r.key.trim() || 'UNNAMED_KEY';
      const val = r.isSecret || globalMasked ? (r.value ? maskValue(r.value) : '') : r.value;
      return `${k}=${val}`;
    });
    try {
      await navigator.clipboard.writeText(maskedLines.join('\n'));
    } catch {
      // Clipboard API unavailable
    }
    setCopiedMasked(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedMasked(false), 1500);
  }, [rows, globalMasked]);

  const toggleRowReveal = useCallback((id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E2230] bg-[#161922] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="text-[12.5px] font-semibold text-[#ECEEF2]">.env Vault Editor</span>
          <span className="rounded border border-[#2A2F40] bg-[#0F1117] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#9499A6]">
            {summaryCounts.valid} valid / {summaryCounts.issues} alert
            {summaryCounts.issues === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Global Mask Toggle */}
          <button
            type="button"
            onClick={() => {
              setGlobalMasked((m) => !m);
              setRevealedIds({});
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117] px-2.5 text-[11px] font-medium text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
          >
            {globalMasked ? (
              <>
                <Eye className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
                <span>Reveal All</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5 text-[#FBBF24]" strokeWidth={1.6} />
                <span>Mask Secrets</span>
              </>
            )}
          </button>

          {/* Copy Masked Export */}
          <button
            type="button"
            onClick={handleCopyMaskedExport}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#2A2F40] bg-[#0F1117] px-2.5 font-mono text-[10.5px] text-[#ECEEF2] hover:border-[#3B82F6] cursor-pointer"
          >
            {copiedMasked ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#22C55E]" strokeWidth={1.75} />
                <span className="text-[#22C55E]">Copied Masked</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
                <span>Copy Masked .env</span>
              </>
            )}
          </button>

          {/* Form / Raw Switch */}
          <div className="inline-flex h-7 items-center rounded border border-[#2A2F40] bg-[#0A0B0E] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('form')}
              className={`inline-flex h-full items-center gap-1 rounded-[4px] px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                viewMode === 'form'
                  ? 'bg-[#1E2230] text-[#ECEEF2]'
                  : 'text-[#636875] hover:text-[#9499A6]'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" strokeWidth={1.6} />
              <span>Form</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('raw')}
              className={`inline-flex h-full items-center gap-1 rounded-[4px] px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                viewMode === 'raw'
                  ? 'bg-[#1E2230] text-[#ECEEF2]'
                  : 'text-[#636875] hover:text-[#9499A6]'
              }`}
            >
              <FileText className="h-3 w-3" strokeWidth={1.6} />
              <span>Raw</span>
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="bg-[#0A0B0E] p-3.5">
        {viewMode === 'form' ? (
          <div className="space-y-2">
            {rows.map((row) => {
              const code = validationMap.get(row.id) ?? 'VALID';
              const showMaskedField = row.isSecret && globalMasked && !revealedIds[row.id];

              const badgeStyle =
                code === 'VALID'
                  ? 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]'
                  : code === 'EMPTY_VALUE'
                    ? 'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FBBF24]'
                    : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#F87171]';

              const badgeLabel =
                code === 'VALID'
                  ? 'VALID'
                  : code === 'EMPTY_VALUE'
                    ? 'EMPTY'
                    : code === 'DUPLICATE_KEY'
                      ? 'DUPLICATE'
                      : 'INVALID KEY';

              return (
                <div
                  key={row.id}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-lg border border-[#1E2230] bg-[#0F1117] p-2"
                >
                  <button
                    type="button"
                    onClick={() => handleUpdateRow(row.id, { isSecret: !row.isSecret })}
                    title={row.isSecret ? 'Marked as secret (click to unmark)' : 'Public variable'}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                      row.isSecret
                        ? 'border-[#3B82F6]/35 bg-[#3B82F6]/10 text-[#60A5FA]'
                        : 'border-[#2A2F40] bg-[#161922] text-[#636875]'
                    }`}
                  >
                    <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>

                  <input
                    type="text"
                    value={row.key}
                    onChange={(e) => handleUpdateRow(row.id, { key: e.target.value })}
                    aria-label="Environment key"
                    placeholder="VARIABLE_KEY"
                    className="h-8 w-44 sm:w-48 shrink-0 rounded border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11.5px] font-medium text-[#ECEEF2] outline-none focus:border-[#3B82F6]"
                  />

                  <div className="relative flex min-w-0 flex-1 items-center">
                    <input
                      type={showMaskedField ? 'password' : 'text'}
                      value={row.value}
                      onChange={(e) => handleUpdateRow(row.id, { value: e.target.value })}
                      aria-label={`Value for ${row.key || 'variable'}`}
                      placeholder="(empty)"
                      className="h-8 w-full rounded border border-[#2A2F40] bg-[#161922] pr-8 pl-2.5 font-mono text-[11.5px] text-[#ECEEF2] placeholder-[#636875] outline-none focus:border-[#3B82F6]"
                    />
                    {row.isSecret && (
                      <button
                        type="button"
                        onClick={() => toggleRowReveal(row.id)}
                        aria-label={showMaskedField ? 'Reveal value' : 'Mask value'}
                        className="absolute right-2 text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
                      >
                        {showMaskedField ? (
                          <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" strokeWidth={1.6} />
                        )}
                      </button>
                    )}
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded border px-2 py-1 font-mono text-[9.5px] font-semibold ${badgeStyle}`}
                  >
                    {code === 'VALID' ? (
                      <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                    ) : (
                      <AlertCircle className="h-3 w-3" strokeWidth={1.75} />
                    )}
                    <span>{badgeLabel}</span>
                  </span>

                  {allowAddRemove && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(row.id)}
                      aria-label={`Remove ${row.key}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#2A2F40] bg-[#161922] text-[#636875] transition-colors hover:border-[#EF4444]/40 hover:text-[#F87171] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                  )}
                </div>
              );
            })}

            {allowAddRemove && (
              <button
                type="button"
                onClick={handleAddRow}
                className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-md border border-dashed border-[#2A2F40] bg-[#0F1117] px-3 font-mono text-[11px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Add Environment Variable</span>
              </button>
            )}
          </div>
        ) : (
          <div>
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#636875]">
              <span>Raw .env Buffer (Bidirectional Sync)</span>
              <span>{rows.length} variables</span>
            </div>
            <textarea
              value={globalMasked ? serializeEnvRows(rows.map((r) => ({ ...r, value: r.isSecret && r.value ? maskValue(r.value) : r.value }))) : rawText}
              onChange={(e) => {
                if (globalMasked) return;
                handleRawChange(e.target.value);
              }}
              readOnly={globalMasked}
              spellCheck={false}
              aria-label="Raw environment file editor"
              className="h-56 w-full resize-none rounded-lg border border-[#1E2230] bg-[#0F1117] p-3 font-mono text-[12px] leading-relaxed text-[#ECEEF2] outline-none focus:border-[#3B82F6]"
            />
            {globalMasked && (
              <p className="mt-1.5 font-mono text-[10.5px] text-[#9499A6]">
                Raw buffer is masked while Secret Masking is active. Click Reveal All to edit raw plaintext.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
