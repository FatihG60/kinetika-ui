import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Braces,
  CheckCircle2,
  FileJson,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

export type SchemaFieldType = 'string' | 'number' | 'boolean' | 'enum' | 'array' | 'object';

export interface SchemaFieldSpec {
  key: string;
  path: string;
  parentPath: string | null;
  type: SchemaFieldType;
  required: boolean;
  constraint: string;
  sampleValue: string;
  driftValue?: string;
  driftViolation?: string;
}

export interface StructuredOutputSchemaProps {
  /** Enforce strict JSON Schema rules (additionalProperties: false & bounds check) */
  strictMode?: boolean;
  /** Interval in milliseconds between sequential field validations */
  stepDelayMs?: number;
  /** Automatically begin sequential schema streaming on mount and replay */
  autoPlay?: boolean;
  /** Primary accent color for active SVG path and selected node */
  accentColor?: string;
  /** Incrementing key to reset and replay the validation stream */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

const SCHEMA_FIELDS: SchemaFieldSpec[] = [
  {
    key: 'root',
    path: 'IncidentReport',
    parentPath: null,
    type: 'object',
    required: true,
    constraint: 'additionalProperties: false',
    sampleValue: '{...}',
  },
  {
    key: 'incident_id',
    path: 'incident_id',
    parentPath: 'IncidentReport',
    type: 'string',
    required: true,
    constraint: 'pattern: ^INC-[0-9]{4}$',
    sampleValue: '"INC-4821"',
  },
  {
    key: 'severity',
    path: 'severity',
    parentPath: 'IncidentReport',
    type: 'enum',
    required: true,
    constraint: 'enum: [P0, P1, P2]',
    sampleValue: '"P1"',
    driftValue: '"CRITICAL"',
    driftViolation: 'Enum mismatch: "CRITICAL" not in [P0, P1, P2]',
  },
  {
    key: 'p99_ms',
    path: 'p99_ms',
    parentPath: 'IncidentReport',
    type: 'number',
    required: true,
    constraint: 'minimum: 0, exclusiveMax: 10000',
    sampleValue: '14.2',
  },
  {
    key: 'tags',
    path: 'tags',
    parentPath: 'IncidentReport',
    type: 'array',
    required: false,
    constraint: 'items: string, maxItems: 4',
    sampleValue: '["ingress", "drain"]',
  },
  {
    key: 'mitigated',
    path: 'mitigated',
    parentPath: 'IncidentReport',
    type: 'boolean',
    required: true,
    constraint: 'type: boolean',
    sampleValue: 'true',
  },
  {
    key: 'extra_debug',
    path: 'extra_debug',
    parentPath: 'IncidentReport',
    type: 'string',
    required: false,
    constraint: 'undeclared key (strict blocked)',
    sampleValue: '"trace-tmp"',
    driftValue: '"trace-tmp"',
    driftViolation: 'Strict violation: additionalProperties is false',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function typeBadgeStyle(type: SchemaFieldType): { color: string; bg: string } {
  switch (type) {
    case 'object':
      return { color: '#60A5FA', bg: 'rgba(96, 165, 250, 0.14)' };
    case 'string':
      return { color: '#34D399', bg: 'rgba(52, 211, 153, 0.14)' };
    case 'number':
      return { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)' };
    case 'boolean':
      return { color: '#A78BFA', bg: 'rgba(167, 139, 250, 0.14)' };
    case 'enum':
      return { color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.14)' };
    case 'array':
      return { color: '#EC4899', bg: 'rgba(236, 72, 153, 0.14)' };
  }
}

export const StructuredOutputSchema: React.FC<StructuredOutputSchemaProps> = ({
  strictMode = true,
  stepDelayMs = 450,
  autoPlay = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const safeDelay = Number.isFinite(stepDelayMs)
    ? Math.max(200, Math.min(1200, stepDelayMs))
    : 450;

  const [strict, setStrict] = useState<boolean>(strictMode);
  const [viewMode, setViewMode] = useState<'schema' | 'json'>('json');
  const [simulateDrift, setSimulateDrift] = useState<boolean>(false);
  const [selectedKey, setSelectedKey] = useState<string>('severity');
  const [validatedCount, setValidatedCount] = useState<number>(0);
  const [isStreaming, setIsStreaming] = useState<boolean>(autoPlay);
  const [localReplay, setLocalReplay] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  useEffect(() => {
    setStrict(strictMode);
  }, [strictMode]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const activeFields = useMemo(
    () =>
      simulateDrift
        ? SCHEMA_FIELDS
        : SCHEMA_FIELDS.filter((f) => f.key !== 'extra_debug'),
    [simulateDrift],
  );

  const startStream = useCallback(
    (play: boolean) => {
      if (reducedMotion && play) {
        setValidatedCount(activeFields.length);
        setIsStreaming(false);
        return;
      }
      setValidatedCount(play ? 1 : activeFields.length);
      setIsStreaming(play);
    },
    [activeFields.length, reducedMotion],
  );

  useEffect(() => {
    startStream(autoPlay);
  }, [replayKey, localReplay, autoPlay, startStream]);

  // Sequential validation stream via RAF + dt clamp
  const elapsedRef = useRef<number>(0);
  useEffect(() => {
    if (!isStreaming) return undefined;
    if (validatedCount >= activeFields.length) {
      setIsStreaming(false);
      return undefined;
    }

    if (reducedMotion) {
      setValidatedCount(activeFields.length);
      setIsStreaming(false);
      return undefined;
    }

    elapsedRef.current = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const onVisibility = () => {
      if (!document.hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dtMs = Math.max(0, Math.min(now - lastTime, 50));
      lastTime = now;
      elapsedRef.current += dtMs;

      if (elapsedRef.current >= safeDelay) {
        elapsedRef.current = 0;
        setValidatedCount((prev) => {
          const next = Math.min(activeFields.length, prev + 1);
          return next;
        });
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isStreaming, validatedCount, activeFields.length, safeDelay, reducedMotion]);

  const leafFields = useMemo(
    () => activeFields.filter((f) => f.parentPath !== null),
    [activeFields],
  );

  const violationCount = useMemo(() => {
    if (!simulateDrift) return 0;
    let count = 0;
    for (let i = 0; i < Math.min(validatedCount, activeFields.length); i++) {
      const f = activeFields[i];
      if (f.key === 'severity') count += 1;
      if (f.key === 'extra_debug' && strict) count += 1;
    }
    return count;
  }, [simulateDrift, strict, validatedCount, activeFields]);

  const svgWidth = 560;
  const rowHeight = 38;
  const svgHeight = Math.max(180, 28 + leafFields.length * rowHeight);
  const rootX = 76;
  const rootY = svgHeight / 2;
  const childX = 246;

  const selectedSpec =
    activeFields.find((f) => f.key === selectedKey) ?? activeFields[1] ?? activeFields[0];

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            {strict ? (
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
            ) : (
              <Braces className="h-3.5 w-3.5" strokeWidth={1.6} />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Structured Output Validator
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] tabular-nums"
                style={{
                  borderColor:
                    violationCount > 0 ? 'rgba(239, 68, 68, 0.45)' : 'rgba(34, 197, 94, 0.4)',
                  backgroundColor:
                    violationCount > 0 ? 'rgba(239, 68, 68, 0.14)' : 'rgba(34, 197, 94, 0.14)',
                  color: violationCount > 0 ? '#EF4444' : '#22C55E',
                }}
              >
                {violationCount > 0
                  ? `${violationCount} schema error${violationCount > 1 ? 's' : ''}`
                  : `${Math.min(validatedCount, activeFields.length)}/${activeFields.length} valid`}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Sequential field verification · Click SVG nodes to inspect constraints
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Strict Mode Toggle */}
          <button
            type="button"
            onClick={() => setStrict((prev) => !prev)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[10.5px] transition-colors cursor-pointer"
            style={{
              borderColor: strict ? accentColor : '#2A2F40',
              backgroundColor: strict ? `${accentColor}22` : '#161922',
              color: strict ? '#ECEEF2' : '#9499A6',
            }}
          >
            <Lock className="h-3 w-3" strokeWidth={1.6} />
            <span>Strict: {strict ? 'ON' : 'OFF'}</span>
          </button>

          {/* Drift Payload Toggle */}
          <button
            type="button"
            onClick={() => {
              setSimulateDrift((prev) => !prev);
              setLocalReplay((k) => k + 1);
            }}
            className="inline-flex h-7 items-center gap-1 rounded-md border px-2 font-mono text-[10.5px] transition-colors cursor-pointer"
            style={{
              borderColor: simulateDrift ? '#F59E0B' : '#2A2F40',
              backgroundColor: simulateDrift ? 'rgba(245, 158, 11, 0.16)' : '#161922',
              color: simulateDrift ? '#F59E0B' : '#9499A6',
            }}
          >
            <ShieldAlert className="h-3 w-3" strokeWidth={1.6} />
            <span>{simulateDrift ? 'Drift Payload' : 'Clean Payload'}</span>
          </button>

          {/* Replay Stream */}
          <button
            type="button"
            onClick={() => setLocalReplay((k) => k + 1)}
            aria-label="Replay validation stream"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            {isStreaming ? (
              <Play className="h-3 w-3 text-[#3B82F6]" strokeWidth={1.6} />
            ) : (
              <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            )}
          </button>
        </div>
      </div>

      {/* SVG Validation Tree */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#636875]">
            SVG Schema Validation Tree
          </span>
          <div className="inline-flex rounded-md border border-[#2A2F40] bg-[#161922] p-0.5 font-mono text-[10px]">
            <button
              type="button"
              onClick={() => setViewMode('schema')}
              className="rounded px-2 py-0.5 transition-colors cursor-pointer"
              style={{
                backgroundColor: viewMode === 'schema' ? accentColor : 'transparent',
                color: viewMode === 'schema' ? '#FFFFFF' : '#9499A6',
              }}
            >
              Schema
            </button>
            <button
              type="button"
              onClick={() => setViewMode('json')}
              className="rounded px-2 py-0.5 transition-colors cursor-pointer"
              style={{
                backgroundColor: viewMode === 'json' ? accentColor : 'transparent',
                color: viewMode === 'json' ? '#FFFFFF' : '#9499A6',
              }}
            >
              JSON
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#1E2230] bg-[#0F1117]">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full min-w-[440px] select-none"
            style={{ height: `${Math.min(250, svgHeight)}px` }}
            role="img"
            aria-label="Structured output SVG validation tree"
          >
            <defs>
              <filter id={`node-glow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Root Object Node */}
            <g
              transform={`translate(${rootX}, ${rootY})`}
              onClick={() => setSelectedKey('root')}
              className="cursor-pointer"
            >
              <rect
                x={-58}
                y={-18}
                width={116}
                height={36}
                rx={7}
                fill="#161922"
                stroke={selectedKey === 'root' ? accentColor : '#2A2F40'}
                strokeWidth={1.6}
              />
              <text
                x={0}
                y={-1}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="var(--font-mono)"
                fill="#ECEEF2"
              >
                IncidentReport
              </text>
              <text
                x={0}
                y={11}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="var(--font-mono)"
                fill="#60A5FA"
              >
                {strict ? 'strict object' : 'loose object'}
              </text>
            </g>

            {/* Field Branches */}
            {leafFields.map((field, idx) => {
              const globalIndex = activeFields.findIndex((f) => f.key === field.key);
              const isValidated = globalIndex < validatedCount;
              const isCurrent = isStreaming && globalIndex === validatedCount - 1;
              const hasError =
                isValidated &&
                simulateDrift &&
                (field.key === 'severity' || (field.key === 'extra_debug' && strict));

              const y = 24 + idx * rowHeight;
              const mx = (rootX + 58 + childX) / 2;
              const edgePath = `M ${rootX + 58} ${rootY} C ${mx} ${rootY}, ${mx} ${y}, ${childX} ${y}`;
              const badge = typeBadgeStyle(field.type);
              const strokeColor = hasError
                ? '#EF4444'
                : isValidated
                  ? isCurrent
                    ? accentColor
                    : '#22C55E'
                  : '#2A2F40';
              const isSelected = selectedKey === field.key;

              return (
                <g
                  key={field.key}
                  onClick={() => setSelectedKey(field.key)}
                  className="cursor-pointer"
                >
                  <path
                    d={edgePath}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isSelected || isCurrent ? 2 : 1.3}
                    strokeOpacity={isValidated ? 0.9 : 0.45}
                    strokeDasharray={isValidated ? undefined : '4 3'}
                  />

                  <rect
                    x={childX}
                    y={y - 14}
                    width={296}
                    height={28}
                    rx={6}
                    fill={isSelected ? '#192033' : '#161922'}
                    stroke={isSelected ? accentColor : hasError ? '#EF4444' : '#2A2F40'}
                    strokeWidth={isSelected ? 1.6 : 1.1}
                    filter={isCurrent ? `url(#node-glow-${uid})` : undefined}
                  />

                  {/* Status dot / checkmark */}
                  {isValidated ? (
                    hasError ? (
                      <circle cx={childX + 14} cy={y} r={5} fill="#EF4444" />
                    ) : (
                      <g transform={`translate(${childX + 14}, ${y})`}>
                        <circle r={5.5} fill="rgba(34, 197, 94, 0.2)" stroke="#22C55E" strokeWidth={1.2} />
                        <path
                          d="M -2.5 0 L -0.7 1.8 L 2.8 -1.8"
                          fill="none"
                          stroke="#22C55E"
                          strokeWidth={1.4}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    )
                  ) : (
                    <circle
                      cx={childX + 14}
                      cy={y}
                      r={4.5}
                      fill="none"
                      stroke="#636875"
                      strokeWidth={1.2}
                    />
                  )}

                  {/* Field Name */}
                  <text
                    x={childX + 27}
                    y={y + 3.5}
                    fontSize="10.5"
                    fontFamily="var(--font-mono)"
                    fill={isValidated ? '#ECEEF2' : '#636875'}
                  >
                    {field.path}
                    {field.required ? '*' : ''}
                  </text>

                  {/* Type Pill */}
                  <rect
                    x={childX + 132}
                    y={y - 8}
                    width={52}
                    height={16}
                    rx={4}
                    fill={badge.bg}
                  />
                  <text
                    x={childX + 158}
                    y={y + 3}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontFamily="var(--font-mono)"
                    fill={badge.color}
                  >
                    {field.type}
                  </text>

                  {/* Value or Status */}
                  <text
                    x={childX + 194}
                    y={y + 3}
                    fontSize="9.5"
                    fontFamily="var(--font-mono)"
                    fill={
                      !isValidated
                        ? '#636875'
                        : hasError
                          ? '#EF4444'
                          : '#9499A6'
                    }
                  >
                    {!isValidated
                      ? 'pending...'
                      : simulateDrift && field.driftValue
                        ? field.driftValue
                        : field.sampleValue}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Schema vs JSON Inspector Panel */}
      <div className="bg-[#0F1117] px-4 py-3">
        {viewMode === 'json' ? (
          <div className="rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3 font-mono text-[11.5px] leading-relaxed">
            <div className="text-[#636875]">{'{'}</div>
            {leafFields.map((field, idx) => {
              const globalIndex = activeFields.findIndex((f) => f.key === field.key);
              const isVisible = globalIndex < validatedCount;
              const isSelected = selectedKey === field.key;
              const valText =
                simulateDrift && field.driftValue ? field.driftValue : field.sampleValue;
              const hasError =
                isVisible &&
                simulateDrift &&
                (field.key === 'severity' || (field.key === 'extra_debug' && strict));

              return (
                <div
                  key={field.key}
                  onClick={() => setSelectedKey(field.key)}
                  className="flex flex-wrap items-center justify-between gap-2 rounded px-2 py-0.5 transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? `${accentColor}1C` : 'transparent',
                    opacity: isVisible ? 1 : 0.32,
                  }}
                >
                  <div>
                    <span className="text-[#9499A6]">  &quot;{field.path}&quot;: </span>
                    <span className={hasError ? 'text-[#EF4444]' : 'text-[#34D399]'}>
                      {isVisible ? valText : '...'}
                    </span>
                    {idx < leafFields.length - 1 && <span className="text-[#636875]">,</span>}
                  </div>
                  {isVisible && (
                    <span className="inline-flex items-center gap-1 text-[10px]">
                      {hasError ? (
                        <>
                          <AlertTriangle className="h-3 w-3 text-[#EF4444]" strokeWidth={1.7} />
                          <span className="text-[#EF4444]">
                            {field.driftViolation ?? 'Invalid'}
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3 text-[#22C55E]" strokeWidth={1.7} />
                          <span className="text-[#636875]">valid</span>
                        </>
                      )}
                    </span>
                  )}
                </div>
              );
            })}
            <div className="text-[#636875]">{'}'}</div>
          </div>
        ) : (
          <div className="space-y-2 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-3 font-mono text-[11px]">
            <div className="flex items-center justify-between border-b border-[#1E2230] pb-2 text-[#9499A6]">
              <span className="inline-flex items-center gap-1.5 text-[#ECEEF2]">
                <FileJson className="h-3.5 w-3.5" style={{ color: accentColor }} strokeWidth={1.6} />
                JSON Schema Draft 2020-12
              </span>
              <span>
                additionalProperties:{' '}
                <strong className={strict ? 'text-[#22C55E]' : 'text-[#F59E0B]'}>
                  {strict ? 'false' : 'true'}
                </strong>
              </span>
            </div>
            {activeFields
              .filter((f) => f.parentPath !== null && f.key !== 'extra_debug')
              .map((field) => {
                const badge = typeBadgeStyle(field.type);
                const isSelected = selectedKey === field.key;
                return (
                  <div
                    key={field.key}
                    onClick={() => setSelectedKey(field.key)}
                    className="flex flex-wrap items-center justify-between gap-2 rounded px-2 py-1 cursor-pointer"
                    style={{
                      backgroundColor: isSelected ? `${accentColor}1C` : 'transparent',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[#ECEEF2]">{field.path}</span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[9.5px]"
                        style={{ backgroundColor: badge.bg, color: badge.color }}
                      >
                        {field.type}
                      </span>
                      {field.required && (
                        <span className="text-[9.5px] text-[#F59E0B]">required</span>
                      )}
                    </div>
                    <span className="text-[10px] text-[#636875]">{field.constraint}</span>
                  </div>
                );
              })}
          </div>
        )}

        {/* Selected Node Detail Strip */}
        {selectedSpec && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-[#9499A6]">
            <span>
              Rule <span className="text-[#ECEEF2]">{selectedSpec.path}</span>:{' '}
              {selectedSpec.constraint}
            </span>
            <span className="text-[#636875]">
              {selectedSpec.required ? 'Required field' : 'Optional field'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
