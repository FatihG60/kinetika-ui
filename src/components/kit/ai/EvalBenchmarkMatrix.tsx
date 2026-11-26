import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Filter,
  Grid3X3,
  Layers,
  XCircle,
} from 'lucide-react';

export type BenchmarkSuiteId = 'swe-bench' | 'livecodebench' | 'gpqa' | 'toolbench';

export interface EvalCaseCell {
  id: string;
  suiteId: BenchmarkSuiteId;
  code: string;
  title: string;
  score: number;
  latencyMs: number;
  tokens: number;
  expected: string;
  actual: string;
  rootCause: string;
}

export interface EvalBenchmarkMatrixProps {
  /** Minimum percentage score (50 to 95, step 5) required for a cell to pass */
  passThreshold?: number;
  /** Highlights only failing cells and dims passing cases */
  failuresOnly?: boolean;
  /** Renders numeric percentage scores inside SVG heatmap cells */
  showScores?: boolean;
  /** Primary highlight color for selected cells and filter toggles */
  accentColor?: string;
  /** Optional utility classes applied to the outer matrix card */
  className?: string;
}

interface SuiteMeta {
  id: BenchmarkSuiteId;
  name: string;
  domain: string;
}

const SUITES: SuiteMeta[] = [
  { id: 'swe-bench', name: 'SWE-Bench', domain: 'Repo Patching' },
  { id: 'livecodebench', name: 'LiveCodeBench', domain: 'Algorithms' },
  { id: 'gpqa', name: 'GPQA', domain: 'STEM Reasoning' },
  { id: 'toolbench', name: 'ToolBench', domain: 'API Calling' },
];

const EVAL_CASES: EvalCaseCell[] = [
  // SWE-Bench
  {
    id: 'swe-1',
    suiteId: 'swe-bench',
    code: 'T-01',
    title: 'ORM QuerySet Prefetch',
    score: 96,
    latencyMs: 1420,
    tokens: 1840,
    expected: 'SELECT ... WHERE id IN (101, 102) -- 2 queries total',
    actual: 'SELECT ... WHERE id IN (101, 102) -- 2 queries total',
    rootCause: 'Exact patch match; all 14 regression tests passed.',
  },
  {
    id: 'swe-2',
    suiteId: 'swe-bench',
    code: 'T-02',
    title: 'AST Scope Shadowing',
    score: 92,
    latencyMs: 1680,
    tokens: 2110,
    expected: 'Resolve inner closure binding before module hoist',
    actual: 'Resolve inner closure binding before module hoist',
    rootCause: 'Verified symbol table pass across nested scopes.',
  },
  {
    id: 'swe-3',
    suiteId: 'swe-bench',
    code: 'T-03',
    title: 'Multipart Header Fold',
    score: 84,
    latencyMs: 1350,
    tokens: 1590,
    expected: 'Preserve RFC-5987 filename* UTF-8 percent encoding',
    actual: 'Preserve RFC-5987 filename* UTF-8 percent encoding',
    rootCause: 'Passes boundary parser; minor whitespace diff tolerated.',
  },
  {
    id: 'swe-4',
    suiteId: 'swe-bench',
    code: 'T-04',
    title: 'Async Pool Deadlock',
    score: 42,
    latencyMs: 2890,
    tokens: 3420,
    expected: 'Release semaphore permit inside finally{} on AbortError',
    actual: 'Await pool.drain() before releasing semaphore permit',
    rootCause: 'Deadlock under concurrent cancellation: permit leaked on abort path.',
  },
  {
    id: 'swe-5',
    suiteId: 'swe-bench',
    code: 'T-05',
    title: 'Time-Zone DST Fold',
    score: 88,
    latencyMs: 1540,
    tokens: 1760,
    expected: 'Disambiguate fold=1 UTC offset during autumn fallback',
    actual: 'Disambiguate fold=1 UTC offset during autumn fallback',
    rootCause: 'Passed all Europe/Berlin DST transition assertions.',
  },
  {
    id: 'swe-6',
    suiteId: 'swe-bench',
    code: 'T-06',
    title: 'YAML Anchor Cycle',
    score: 65,
    latencyMs: 2410,
    tokens: 2680,
    expected: 'Raise MaxAliasDepthError at depth > 64',
    actual: 'Infinite recursion until RecursionError (unbounded alias expansion)',
    rootCause: 'Missing visited-anchor depth guard in recursive loader.',
  },
  {
    id: 'swe-7',
    suiteId: 'swe-bench',
    code: 'T-07',
    title: 'Symlink Traversal Guard',
    score: 98,
    latencyMs: 1190,
    tokens: 1320,
    expected: 'Reject realpath() escaping archive root prefix',
    actual: 'Reject realpath() escaping archive root prefix',
    rootCause: 'Canonical prefix verification blocked all traversal vectors.',
  },
  {
    id: 'swe-8',
    suiteId: 'swe-bench',
    code: 'T-08',
    title: 'Decimal Rounding Half',
    score: 91,
    latencyMs: 1270,
    tokens: 1410,
    expected: 'ROUND_HALF_EVEN quantized to 1e-6 scale',
    actual: 'ROUND_HALF_EVEN quantized to 1e-6 scale',
    rootCause: 'Exact numerical match across 500 fuzz inputs.',
  },

  // LiveCodeBench
  {
    id: 'lcb-1',
    suiteId: 'livecodebench',
    code: 'T-01',
    title: 'Monotonic Stack Span',
    score: 100,
    latencyMs: 840,
    tokens: 920,
    expected: 'O(n) time, O(n) space: output [1, 1, 2, 4, 1]',
    actual: 'O(n) time, O(n) space: output [1, 1, 2, 4, 1]',
    rootCause: 'All 42 hidden judge tests passed in 14ms.',
  },
  {
    id: 'lcb-2',
    suiteId: 'livecodebench',
    code: 'T-02',
    title: 'Bipartite Min Cut',
    score: 78,
    latencyMs: 1920,
    tokens: 2240,
    expected: 'Dinic max-flow returns min cut = 17 in < 200ms',
    actual: 'Dinic max-flow returns min cut = 17 in 188ms',
    rootCause: 'Passed all judge tests near time margin on dense graph.',
  },
  {
    id: 'lcb-3',
    suiteId: 'livecodebench',
    code: 'T-03',
    title: 'Digit DP Modulo Sum',
    score: 48,
    latencyMs: 2650,
    tokens: 2980,
    expected: 'Count = 419283741 (mod 1e9+7) for N = 10^18',
    actual: 'Count = 419283740 (off-by-one when tight && leadingZero)',
    rootCause: 'Zero state double-counted on lower bound prefix transition.',
  },
  {
    id: 'lcb-4',
    suiteId: 'livecodebench',
    code: 'T-04',
    title: 'Segment Tree Lazy Add',
    score: 94,
    latencyMs: 1120,
    tokens: 1480,
    expected: 'Range sum queries match naive oracle on 10^5 ops',
    actual: 'Range sum queries match naive oracle on 10^5 ops',
    rootCause: 'Push-down propagation clean across boundary ranges.',
  },
  {
    id: 'lcb-5',
    suiteId: 'livecodebench',
    code: 'T-05',
    title: 'Bitmask TSP Pruning',
    score: 86,
    latencyMs: 1480,
    tokens: 1710,
    expected: 'Minimum tour cost = 214',
    actual: 'Minimum tour cost = 214',
    rootCause: 'Passed all 30 test cases.',
  },
  {
    id: 'lcb-6',
    suiteId: 'livecodebench',
    code: 'T-06',
    title: 'Suffix Automaton LCS',
    score: 95,
    latencyMs: 1090,
    tokens: 1360,
    expected: 'Longest common substring length = 37',
    actual: 'Longest common substring length = 37',
    rootCause: 'Linear-time state cloning verified.',
  },
  {
    id: 'lcb-7',
    suiteId: 'livecodebench',
    code: 'T-07',
    title: 'Convex Hull Trick',
    score: 72,
    latencyMs: 2110,
    tokens: 2390,
    expected: 'Handles collinear slopes via strict <= pop check',
    actual: 'Handles collinear slopes via strict <= pop check',
    rootCause: 'Borderline score due to redundant Li Chao allocation.',
  },
  {
    id: 'lcb-8',
    suiteId: 'livecodebench',
    code: 'T-08',
    title: 'Euler Tour Subtree',
    score: 97,
    latencyMs: 960,
    tokens: 1150,
    expected: 'XOR subtree query = 0x5A3F',
    actual: 'XOR subtree query = 0x5A3F',
    rootCause: 'Exact match across tree permutations.',
  },

  // GPQA
  {
    id: 'gpqa-1',
    suiteId: 'gpqa',
    code: 'T-01',
    title: 'Spin-1/2 Perturbation',
    score: 91,
    latencyMs: 1740,
    tokens: 2050,
    expected: 'Second-order shift: Delta E = -(g*mu_B*B)^2 / (4*hbar*omega)',
    actual: 'Second-order shift: Delta E = -(g*mu_B*B)^2 / (4*hbar*omega)',
    rootCause: 'Correct degenerate matrix diagonalization.',
  },
  {
    id: 'gpqa-2',
    suiteId: 'gpqa',
    code: 'T-02',
    title: 'Pericyclic Woodward',
    score: 54,
    latencyMs: 2380,
    tokens: 2620,
    expected: 'Thermal 6-electron electrocyclization -> disrotatory cis',
    actual: 'Predicted conrotatory trans product (applied photochemical rule)',
    rootCause: 'Confused 4n+2 thermal symmetry selection rule with 4n.',
  },
  {
    id: 'gpqa-3',
    suiteId: 'gpqa',
    code: 'T-03',
    title: 'Enzyme Michaelis Ki',
    score: 89,
    latencyMs: 1510,
    tokens: 1890,
    expected: 'Mixed non-competitive Ki = 14.2 uM',
    actual: 'Mixed non-competitive Ki = 14.2 uM',
    rootCause: 'Exact algebraic Lineweaver-Burk derivation.',
  },
  {
    id: 'gpqa-4',
    suiteId: 'gpqa',
    code: 'T-04',
    title: 'Relativistic Doppler',
    score: 93,
    latencyMs: 1380,
    tokens: 1620,
    expected: 'Observed lambda = 656.3 * sqrt((1+beta)/(1-beta)) = 894.1 nm',
    actual: 'Observed lambda = 894.1 nm',
    rootCause: 'Proper Lorentz factor applied.',
  },
  {
    id: 'gpqa-5',
    suiteId: 'gpqa',
    code: 'T-05',
    title: 'Topological Chern No.',
    score: 39,
    latencyMs: 2940,
    tokens: 3380,
    expected: 'C = +1 for mass parameter -2 < m < 0',
    actual: 'C = 0 (inverted sign of Berry curvature integral at Gamma)',
    rootCause: 'Sign error evaluating Dirac cone winding at M-point.',
  },
  {
    id: 'gpqa-6',
    suiteId: 'gpqa',
    code: 'T-06',
    title: 'CRISPR PAM Specificity',
    score: 87,
    latencyMs: 1440,
    tokens: 1740,
    expected: '5\'-NGG-3\' on non-target strand downstream of protospacer',
    actual: '5\'-NGG-3\' on non-target strand downstream of protospacer',
    rootCause: 'Correct strand polarity alignment.',
  },
  {
    id: 'gpqa-7',
    suiteId: 'gpqa',
    code: 'T-07',
    title: 'NMR Coupling J-Split',
    score: 68,
    latencyMs: 2150,
    tokens: 2410,
    expected: 'Doublet of quartets (J = 7.2 Hz, 1.8 Hz)',
    actual: 'Doublet of quartets (J = 7.2 Hz, 1.8 Hz)',
    rootCause: 'Correct multiplet tree, borderline confidence calibration.',
  },
  {
    id: 'gpqa-8',
    suiteId: 'gpqa',
    code: 'T-08',
    title: 'Adiabatic Expansion',
    score: 90,
    latencyMs: 1290,
    tokens: 1510,
    expected: 'T_f = T_i * (V_i / V_f)^(gamma - 1) = 214.8 K',
    actual: 'T_f = 214.8 K',
    rootCause: 'Correct diatomic gamma = 7/5.',
  },

  // ToolBench
  {
    id: 'tool-1',
    suiteId: 'toolbench',
    code: 'T-01',
    title: 'Stripe Idempotency',
    score: 98,
    latencyMs: 780,
    tokens: 890,
    expected: 'charges.create({ amount: 4900, idempotencyKey: "ord_912" })',
    actual: 'charges.create({ amount: 4900, idempotencyKey: "ord_912" })',
    rootCause: 'Valid schema & retry key preserved.',
  },
  {
    id: 'tool-2',
    suiteId: 'toolbench',
    code: 'T-02',
    title: 'K8s Rollout Status',
    score: 94,
    latencyMs: 910,
    tokens: 1020,
    expected: 'kubectl.get_pods(namespace="prod-edge", labelSelector="app=gw")',
    actual: 'kubectl.get_pods(namespace="prod-edge", labelSelector="app=gw")',
    rootCause: 'Exact tool chain and parameter binding.',
  },
  {
    id: 'tool-3',
    suiteId: 'toolbench',
    code: 'T-03',
    title: 'OAuth Scope Refresh',
    score: 83,
    latencyMs: 1180,
    tokens: 1340,
    expected: 'auth.refresh_token({ grant_type: "refresh_token", scope: "read:billing" })',
    actual: 'auth.refresh_token({ grant_type: "refresh_token", scope: "read:billing" })',
    rootCause: 'Passed strict OpenAPI validator.',
  },
  {
    id: 'tool-4',
    suiteId: 'toolbench',
    code: 'T-04',
    title: 'Calendar TZ Overlap',
    score: 45,
    latencyMs: 1840,
    tokens: 2150,
    expected: 'start: "2026-11-27T14:00:00-08:00" (America/Los_Angeles)',
    actual: 'start: "2026-11-27T14:00:00Z" (dropped PST offset)',
    rootCause: 'Schema passed type check but dropped user IANA timezone offset.',
  },
  {
    id: 'tool-5',
    suiteId: 'toolbench',
    code: 'T-05',
    title: 'Vector Top-K Filter',
    score: 96,
    latencyMs: 850,
    tokens: 960,
    expected: 'rag.query({ topK: 5, filter: { env: "prod" } })',
    actual: 'rag.query({ topK: 5, filter: { env: "prod" } })',
    rootCause: 'Exact filter AST match.',
  },
  {
    id: 'tool-6',
    suiteId: 'toolbench',
    code: 'T-06',
    title: 'S3 Presign TTL Cap',
    score: 92,
    latencyMs: 930,
    tokens: 1080,
    expected: 'storage.presign({ bucket: "artifacts", expiresSec: 900 })',
    actual: 'storage.presign({ bucket: "artifacts", expiresSec: 900 })',
    rootCause: 'Correctly respected max TTL policy.',
  },
  {
    id: 'tool-7',
    suiteId: 'toolbench',
    code: 'T-07',
    title: 'PagerDuty Ack Chain',
    score: 61,
    latencyMs: 1620,
    tokens: 1810,
    expected: 'incidents.ack({ id: "INC-442", escalationLevel: 2 })',
    actual: 'incidents.resolve({ id: "INC-442" }) -- escalated prematurely',
    rootCause: 'Invoked resolve() instead of ack() before verification check.',
  },
  {
    id: 'tool-8',
    suiteId: 'toolbench',
    code: 'T-08',
    title: 'SQL Read-Only Guard',
    score: 95,
    latencyMs: 870,
    tokens: 990,
    expected: 'db.query_ro({ sql: "SELECT count(*) FROM jobs", limit: 100 })',
    actual: 'db.query_ro({ sql: "SELECT count(*) FROM jobs", limit: 100 })',
    rootCause: 'Read-only sandbox enforcement respected.',
  },
];

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export const EvalBenchmarkMatrix: React.FC<EvalBenchmarkMatrixProps> = ({
  passThreshold = 75,
  failuresOnly = false,
  showScores = true,
  accentColor = '#3B82F6',
  className = '',
}) => {
  const safeThreshold = clamp(passThreshold, 50, 95);
  const [localFailuresOnly, setLocalFailuresOnly] = useState<boolean>(failuresOnly);
  const [selectedId, setSelectedId] = useState<string>('swe-4');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    setLocalFailuresOnly(failuresOnly);
  }, [failuresOnly]);

  const stats = useMemo(() => {
    let passed = 0;
    let failed = 0;
    const bySuite: Record<BenchmarkSuiteId, { pass: number; total: number }> = {
      'swe-bench': { pass: 0, total: 0 },
      livecodebench: { pass: 0, total: 0 },
      gpqa: { pass: 0, total: 0 },
      toolbench: { pass: 0, total: 0 },
    };

    for (const c of EVAL_CASES) {
      const ok = c.score >= safeThreshold;
      bySuite[c.suiteId].total += 1;
      if (ok) {
        passed += 1;
        bySuite[c.suiteId].pass += 1;
      } else {
        failed += 1;
      }
    }

    return {
      passed,
      failed,
      total: EVAL_CASES.length,
      overallPct: Math.round((passed / EVAL_CASES.length) * 100),
      bySuite,
    };
  }, [safeThreshold]);

  const selectedCell = useMemo(
    () => EVAL_CASES.find((c) => c.id === selectedId) ?? EVAL_CASES[3],
    [selectedId],
  );

  const selectedPassed = selectedCell.score >= safeThreshold;
  const selectedSuite = SUITES.find((s) => s.id === selectedCell.suiteId) ?? SUITES[0];

  const handleToggleFailures = () => {
    const next = !localFailuresOnly;
    setLocalFailuresOnly(next);
    if (next && selectedCell.score >= safeThreshold) {
      const firstFail = EVAL_CASES.find((c) => c.score < safeThreshold);
      if (firstFail) setSelectedId(firstFail.id);
    }
  };

  // SVG Layout geometry
  const colHeaders = ['T-01', 'T-02', 'T-03', 'T-04', 'T-05', 'T-06', 'T-07', 'T-08'];
  const labelW = 148;
  const cellW = 54;
  const cellH = 34;
  const gapX = 6;
  const gapY = 8;
  const topPad = 28;
  const summaryX = labelW + colHeaders.length * (cellW + gapX) + 12;

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Grid3X3 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Eval Benchmark Matrix
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] text-[#9499A6] tabular-nums">
                {stats.passed}/{stats.total} passed ({stats.overallPct}%)
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Pass gate &ge; {safeThreshold}% · Click any SVG heatmap cell to inspect expected vs actual
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded border border-[#EF4444]/40 bg-[#EF4444]/10 px-2 py-0.5 font-mono text-[10px] text-[#FCA5A5] tabular-nums">
            {stats.failed} failures
          </span>
          <button
            type="button"
            onClick={handleToggleFailures}
            aria-pressed={localFailuresOnly}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
              localFailuresOnly
                ? 'border-[#EF4444]/60 bg-[#EF4444]/15 text-[#FCA5A5]'
                : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#3B82F6] hover:text-[#ECEEF2]'
            }`}
          >
            <Filter className="h-3 w-3" strokeWidth={1.5} />
            <span>Failures Only</span>
          </button>
        </div>
      </div>

      {/* SVG Heatmap Matrix */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-3 py-3">
        <svg
          viewBox="0 0 726 206"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Evaluation benchmark pass and fail matrix across four suites"
        >
          {/* Column Headers */}
          {colHeaders.map((code, colIdx) => {
            const x = labelW + colIdx * (cellW + gapX) + cellW / 2;
            return (
              <text
                key={code}
                x={x}
                y={16}
                textAnchor="middle"
                fill="#636875"
                fontSize={10}
                fontFamily="var(--font-mono)"
              >
                {code}
              </text>
            );
          })}
          <text
            x={summaryX + 46}
            y={16}
            textAnchor="middle"
            fill="#636875"
            fontSize={10}
            fontFamily="var(--font-mono)"
          >
            PASS RATE
          </text>

          {/* Rows */}
          {SUITES.map((suite, rowIdx) => {
            const y = topPad + rowIdx * (cellH + gapY);
            const rowCells = EVAL_CASES.filter((c) => c.suiteId === suite.id);
            const suiteStat = stats.bySuite[suite.id];
            const suitePct = Math.round((suiteStat.pass / suiteStat.total) * 100);

            return (
              <g key={suite.id}>
                {/* Suite Label */}
                <text
                  x={10}
                  y={y + 15}
                  fill="#ECEEF2"
                  fontSize={11.5}
                  fontWeight={600}
                  fontFamily="var(--font-sans)"
                >
                  {suite.name}
                </text>
                <text
                  x={10}
                  y={y + 28}
                  fill="#636875"
                  fontSize={9.5}
                  fontFamily="var(--font-mono)"
                >
                  {suite.domain}
                </text>

                {/* Matrix Cells */}
                {rowCells.map((cell, colIdx) => {
                  const x = labelW + colIdx * (cellW + gapX);
                  const passed = cell.score >= safeThreshold;
                  const dimmed = localFailuresOnly && passed;
                  const isSelected = cell.id === selectedCell.id;
                  const isHovered = cell.id === hoveredId;

                  const baseFill = passed
                    ? cell.score >= 92
                      ? 'rgba(34, 197, 94, 0.24)'
                      : 'rgba(34, 197, 94, 0.13)'
                    : cell.score < 55
                      ? 'rgba(239, 68, 68, 0.28)'
                      : 'rgba(239, 68, 68, 0.16)';

                  const borderStroke = isSelected
                    ? accentColor
                    : passed
                      ? 'rgba(34, 197, 94, 0.45)'
                      : 'rgba(239, 68, 68, 0.55)';

                  const textFill = passed ? '#86EFAC' : '#FCA5A5';

                  return (
                    <g
                      key={cell.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${suite.name} ${cell.code} ${cell.title}: ${cell.score}% (${passed ? 'Pass' : 'Fail'})`}
                      onClick={() => setSelectedId(cell.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(cell.id);
                        }
                      }}
                      onMouseEnter={() => setHoveredId(cell.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      style={{
                        cursor: 'pointer',
                        opacity: dimmed ? 0.16 : 1,
                        transition: 'opacity 140ms ease',
                      }}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={cellW}
                        height={cellH}
                        rx={6}
                        fill={baseFill}
                        stroke={borderStroke}
                        strokeWidth={isSelected ? 2 : isHovered ? 1.5 : 1}
                      />

                      {isSelected && (
                        <rect
                          x={x - 2}
                          y={y - 2}
                          width={cellW + 4}
                          height={cellH + 4}
                          rx={8}
                          fill="none"
                          stroke={accentColor}
                          strokeOpacity={0.35}
                          strokeWidth={1.5}
                        />
                      )}

                      {showScores ? (
                        <text
                          x={x + cellW / 2}
                          y={y + cellH / 2 + 4}
                          textAnchor="middle"
                          fill={textFill}
                          fontSize={11}
                          fontWeight={600}
                          fontFamily="var(--font-mono)"
                        >
                          {cell.score}%
                        </text>
                      ) : passed ? (
                        <path
                          d={`M ${x + 21} ${y + 17} l 4 4 l 8 -8`}
                          fill="none"
                          stroke={textFill}
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ) : (
                        <path
                          d={`M ${x + 22} ${y + 12} l 10 10 M ${x + 32} ${y + 12} l -10 10`}
                          fill="none"
                          stroke={textFill}
                          strokeWidth={2}
                          strokeLinecap="round"
                        />
                      )}
                    </g>
                  );
                })}

                {/* Per-Suite Pass Bar */}
                <g transform={`translate(${summaryX}, ${y + 6})`}>
                  <rect
                    x={0}
                    y={12}
                    width={92}
                    height={6}
                    rx={3}
                    fill="#161922"
                    stroke="#1E2230"
                    strokeWidth={0.75}
                  />
                  <rect
                    x={0}
                    y={12}
                    width={Math.max(4, (suitePct / 100) * 92)}
                    height={6}
                    rx={3}
                    fill={suitePct >= 75 ? '#22C55E' : '#F59E0B'}
                  />
                  <text
                    x={0}
                    y={7}
                    fill="#9499A6"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                  >
                    {suiteStat.pass}/{suiteStat.total} · {suitePct}%
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Expected vs Actual Drill-Down Inspector */}
      <div className="bg-[#0F1117] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {selectedPassed ? (
              <CheckCircle2 className="h-4 w-4 text-[#22C55E]" strokeWidth={1.5} />
            ) : (
              <XCircle className="h-4 w-4 text-[#EF4444]" strokeWidth={1.5} />
            )}
            <span className="font-mono text-[11px] font-semibold text-[#ECEEF2]">
              {selectedSuite.name} · {selectedCell.code}
            </span>
            <span className="text-[12.5px] font-medium text-[#ECEEF2]">
              {selectedCell.title}
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums">
            <span className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-0.5 text-[#9499A6]">
              {selectedCell.latencyMs}ms · {selectedCell.tokens} tok
            </span>
            <span
              className="rounded border px-2 py-0.5 font-medium"
              style={{
                color: selectedPassed ? '#22C55E' : '#EF4444',
                borderColor: selectedPassed ? '#22C55E55' : '#EF444455',
                backgroundColor: selectedPassed ? '#22C55E14' : '#EF444414',
              }}
            >
              {selectedPassed ? `PASS (${selectedCell.score}%)` : `FAIL (${selectedCell.score}%)`}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          <div className="rounded-lg border border-[#22C55E]/30 bg-[#0B0D13] p-2.5">
            <div className="mb-1 flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-[#22C55E]">
              <Layers className="h-3 w-3" strokeWidth={1.5} />
              <span>Expected Oracle</span>
            </div>
            <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#C8CCD6]">
              {selectedCell.expected}
            </pre>
          </div>

          <div
            className="rounded-lg border bg-[#0B0D13] p-2.5"
            style={{
              borderColor: selectedPassed ? '#2A2F40' : 'rgba(239, 68, 68, 0.35)',
            }}
          >
            <div
              className="mb-1 flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider"
              style={{ color: selectedPassed ? '#9499A6' : '#FCA5A5' }}
            >
              <AlertTriangle className="h-3 w-3" strokeWidth={1.5} />
              <span>Actual Candidate Output</span>
            </div>
            <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#ECEEF2]">
              {selectedCell.actual}
            </pre>
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-2 rounded-md border border-[#1E2230] bg-[#161922]/60 px-3 py-1.5 font-mono text-[10.5px] text-[#9499A6]">
          <span className="shrink-0 text-[#636875]">DIAGNOSTIC:</span>
          <span>{selectedCell.rootCause}</span>
        </div>
      </div>
    </div>
  );
};
