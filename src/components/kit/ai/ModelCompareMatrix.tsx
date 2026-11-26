import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Columns2,
  Gauge,
  RotateCcw,
  Scale,
  Timer,
  Zap,
} from 'lucide-react';

export interface ComparePromptScenario {
  id: string;
  label: string;
  prompt: string;
  responseA: string;
  responseB: string;
  ttftMsA: number;
  ttftMsB: number;
  tpsA: number;
  tpsB: number;
}

export interface ModelCompareMatrixProps {
  /** Playback speed multiplier for simulated concurrent streaming */
  streamSpeed?: number;
  /** Toggle TTFT, tokens-per-second, and throughput telemetry bars */
  showMetrics?: boolean;
  /** Primary highlight color for active prompt pills and winner border */
  accentColor?: string;
  /** Incrementing key to retrigger the side-by-side benchmark race */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

const SCENARIOS: ComparePromptScenario[] = [
  {
    id: 'refactor',
    label: 'Race-Safe Hook',
    prompt: 'Prevent stale state writes when overlapping fetch requests resolve out of order.',
    ttftMsA: 128,
    ttftMsB: 264,
    tpsA: 124,
    tpsB: 78,
    responseA: [
      'Attach an AbortController inside useEffect and abort in cleanup:',
      '',
      'const ctrl = new AbortController();',
      'fetch(url, { signal: ctrl.signal })',
      '  .then(r => r.json())',
      '  .then(data => setData(data));',
      'return () => ctrl.abort();',
      '',
      'This cancels superseded requests before commit.',
    ].join('\n'),
    responseB: [
      'Combine AbortController cancellation with a monotonic request ID guard:',
      '',
      '1. Increment seqRef.current on each invocation.',
      '2. Pass controller.signal to fetch and swallow AbortError.',
      '3. Verify seq === seqRef.current before calling setState.',
      '',
      'Dual guards handle both network abort and microtask races cleanly.',
    ].join('\n'),
  },
  {
    id: 'latency',
    label: 'p99 Triage',
    prompt: 'Diagnose p99 spike from 18ms to 210ms after enabling HTTP/3 ingress.',
    ttftMsA: 142,
    ttftMsB: 310,
    tpsA: 116,
    tpsB: 72,
    responseA: [
      'Top candidates for HTTP/3 tail latency:',
      '- UDP GSO segmentation disabled on NIC driver.',
      '- QUIC initial congestion window too small (10 packets).',
      '- Fallback TCP retries triggered by strict middlebox MTU.',
      'Check packet loss counters and enable GRO/GSO offload.',
    ].join('\n'),
    responseB: [
      'Isolate the bottleneck across three layers before tuning:',
      '',
      '1. Transport: inspect QUIC handshake RTT vs 0-RTT hit ratio.',
      '2. Kernel UDP: verify SO_MAX_PACING_RATE and udp_rmem_min.',
      '3. MTU Blackholing: clamp max_udp_payload_size to 1200 bytes.',
      '',
      'Correlate p99 spikes with client ASNs falling back to TCP.',
    ].join('\n'),
  },
  {
    id: 'index',
    label: 'SQL Index Plan',
    prompt: 'Design composite index for WHERE tenant_id = ? AND status = ? ORDER BY created_at DESC.',
    ttftMsA: 115,
    ttftMsB: 248,
    tpsA: 132,
    tpsB: 82,
    responseA: [
      'CREATE INDEX idx_spans_tenant_status_created',
      'ON telemetry_spans (tenant_id, status, created_at DESC);',
      '',
      'Equality predicates lead, range/sort column trails for index-only scan.',
    ].join('\n'),
    responseB: [
      'Use an equality-first composite index with covering payload columns:',
      '',
      'CREATE INDEX CONCURRENTLY idx_spans_lookup',
      'ON telemetry_spans (tenant_id, status, created_at DESC)',
      'INCLUDE (duration_ms, trace_id);',
      '',
      'Eliminates filesort and avoids heap fetches on hot tenant dashboards.',
    ].join('\n'),
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type VoteChoice = 'A' | 'B' | 'tie' | null;

export const ModelCompareMatrix: React.FC<ModelCompareMatrixProps> = ({
  streamSpeed = 1.0,
  showMetrics = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeSpeed = Number.isFinite(streamSpeed) ? Math.max(0.25, Math.min(4, streamSpeed)) : 1.0;

  const [scenarioId, setScenarioId] = useState<string>(SCENARIOS[0].id);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [localReplay, setLocalReplay] = useState<number>(0);

  const [charsA, setCharsA] = useState<number>(0);
  const [charsB, setCharsB] = useState<number>(0);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [doneA, setDoneA] = useState<boolean>(false);
  const [doneB, setDoneB] = useState<boolean>(false);

  const [votes, setVotes] = useState<Record<string, VoteChoice>>({});

  const scenario = useMemo(
    () => SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0],
    [scenarioId],
  );

  const simRef = useRef<{
    elapsedMs: number;
    charsA: number;
    charsB: number;
    doneA: boolean;
    doneB: boolean;
  }>({ elapsedMs: 0, charsA: 0, charsB: 0, doneA: false, doneB: false });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resetRace = useCallback(() => {
    if (reducedMotion) {
      const maxDur = Math.max(
        scenario.ttftMsA + (scenario.responseA.length / (scenario.tpsA * 4)) * 1000,
        scenario.ttftMsB + (scenario.responseB.length / (scenario.tpsB * 4)) * 1000,
      );
      simRef.current = {
        elapsedMs: maxDur,
        charsA: scenario.responseA.length,
        charsB: scenario.responseB.length,
        doneA: true,
        doneB: true,
      };
      setElapsedMs(Math.round(maxDur));
      setCharsA(scenario.responseA.length);
      setCharsB(scenario.responseB.length);
      setDoneA(true);
      setDoneB(true);
      return;
    }

    simRef.current = { elapsedMs: 0, charsA: 0, charsB: 0, doneA: false, doneB: false };
    setElapsedMs(0);
    setCharsA(0);
    setCharsB(0);
    setDoneA(false);
    setDoneB(false);
  }, [reducedMotion, scenario]);

  useEffect(() => {
    resetRace();
  }, [scenario, replayKey, localReplay, resetRace]);

  useEffect(() => {
    if (reducedMotion) return undefined;

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // ~4 chars per token
    const charsPerSecA = scenario.tpsA * 4.0 * safeSpeed;
    const charsPerSecB = scenario.tpsB * 4.0 * safeSpeed;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const sim = simRef.current;
      if (sim.doneA && sim.doneB) return;

      sim.elapsedMs += dt * 1000 * safeSpeed;

      const activeSecA = Math.max(0, (sim.elapsedMs - scenario.ttftMsA) / 1000);
      const activeSecB = Math.max(0, (sim.elapsedMs - scenario.ttftMsB) / 1000);

      const nextA = Math.min(scenario.responseA.length, Math.floor(activeSecA * charsPerSecA));
      const nextB = Math.min(scenario.responseB.length, Math.floor(activeSecB * charsPerSecB));

      sim.charsA = nextA;
      sim.charsB = nextB;

      const finishedA = nextA >= scenario.responseA.length;
      const finishedB = nextB >= scenario.responseB.length;
      sim.doneA = finishedA;
      sim.doneB = finishedB;

      setElapsedMs(Math.round(sim.elapsedMs));
      setCharsA(nextA);
      setCharsB(nextB);
      if (finishedA) setDoneA(true);
      if (finishedB) setDoneB(true);

      if (!finishedA || !finishedB) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [scenario, safeSpeed, reducedMotion, replayKey, localReplay]);

  const currentVote = votes[scenario.id] ?? null;
  const setScenarioVote = (choice: VoteChoice) => {
    setVotes((prev) => ({
      ...prev,
      [scenario.id]: prev[scenario.id] === choice ? null : choice,
    }));
  };

  const tokensA = Math.max(0, Math.ceil(charsA / 4));
  const tokensB = Math.max(0, Math.ceil(charsB / 4));
  const maxTps = Math.max(scenario.tpsA, scenario.tpsB, 1);

  const voteSummary = useMemo(() => {
    let a = 0;
    let b = 0;
    let t = 0;
    for (const v of Object.values(votes)) {
      if (v === 'A') a += 1;
      else if (v === 'B') b += 1;
      else if (v === 'tie') t += 1;
    }
    return { a, b, t };
  }, [votes]);

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Arena Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Columns2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                Model Compare Arena
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] text-[#9499A6] tabular-nums">
                {safeSpeed.toFixed(2)}x stream
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Concurrent TTFT &amp; throughput evaluation
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SCENARIOS.map((item) => {
            const active = item.id === scenario.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScenarioId(item.id)}
                className={`rounded-md border px-2.5 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
                style={
                  active
                    ? {
                        borderColor: accentColor,
                        backgroundColor: `${accentColor}1E`,
                      }
                    : undefined
                }
              >
                {item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setLocalReplay((r) => r + 1)}
            aria-label="Re-run benchmark race"
            className="ml-1 flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Prompt Banner */}
      <div className="border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-2.5">
        <div className="flex items-baseline gap-2 text-[12px]">
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[#636875]">
            Prompt
          </span>
          <span className="text-[#ECEEF2]">{scenario.prompt}</span>
        </div>
      </div>

      {/* Side-by-Side Model Cards */}
      <div className="grid grid-cols-1 divide-y divide-[#1E2230] md:grid-cols-2 md:divide-x md:divide-y-0">
        {(
          [
            {
              key: 'A' as const,
              name: 'Flash-2.5 Mini',
              tag: 'Low Latency',
              ttftMs: scenario.ttftMsA,
              tps: scenario.tpsA,
              text: scenario.responseA.slice(0, charsA),
              tokens: tokensA,
              done: doneA,
              waitingTtft: elapsedMs < scenario.ttftMsA && !doneA,
            },
            {
              key: 'B' as const,
              name: 'Reasoner-Pro v4',
              tag: 'Deep Reasoning',
              ttftMs: scenario.ttftMsB,
              tps: scenario.tpsB,
              text: scenario.responseB.slice(0, charsB),
              tokens: tokensB,
              done: doneB,
              waitingTtft: elapsedMs < scenario.ttftMsB && !doneB,
            },
          ] as const
        ).map((col) => {
          const isWinner = currentVote === col.key;
          const speedBarPct = Math.round((col.tps / maxTps) * 100);
          return (
            <div
              key={col.key}
              className="flex flex-col justify-between p-4 transition-colors"
              style={
                isWinner
                  ? { backgroundColor: '#22C55E0A' }
                  : undefined
              }
            >
              <div>
                {/* Model Header */}
                <div className="flex items-center justify-between gap-2 pb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded border font-mono text-[10.5px] font-semibold"
                      style={{
                        borderColor: isWinner ? '#22C55E' : '#2A2F40',
                        backgroundColor: isWinner ? '#22C55E22' : '#161922',
                        color: isWinner ? '#22C55E' : '#ECEEF2',
                      }}
                    >
                      {col.key}
                    </span>
                    <span className="truncate text-[12.5px] font-semibold text-[#ECEEF2]">
                      {col.name}
                    </span>
                    <span className="rounded border border-[#1E2230] bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] text-[#636875]">
                      {col.tag}
                    </span>
                  </div>

                  {isWinner ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/15 px-2 py-0.5 font-mono text-[10px] font-medium text-[#22C55E]">
                      <Award className="h-3 w-3" strokeWidth={1.5} />
                      Winner
                    </span>
                  ) : (
                    <span
                      className="font-mono text-[10px] tabular-nums"
                      style={{ color: col.done ? '#22C55E' : accentColor }}
                    >
                      {col.done ? 'Complete' : col.waitingTtft ? 'TTFT...' : 'Streaming'}
                    </span>
                  )}
                </div>

                {/* Telemetry Strip */}
                {showMetrics && (
                  <div className="mb-3 space-y-1.5 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5 font-mono text-[10.5px] tabular-nums">
                    <div className="flex items-center justify-between text-[#9499A6]">
                      <span className="inline-flex items-center gap-1">
                        <Timer className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
                        TTFT <strong className="font-medium text-[#ECEEF2]">{col.ttftMs}ms</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Gauge className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
                        <strong className="font-medium text-[#ECEEF2]">{col.tps}</strong> tok/s
                      </span>
                      <span className="text-[#636875]">{col.tokens} tok</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#161922]">
                      <div
                        className="h-full rounded-full transition-[width] duration-150"
                        style={{
                          width: `${col.waitingTtft ? 8 : speedBarPct}%`,
                          backgroundColor: isWinner
                            ? '#22C55E'
                            : col.key === 'A'
                              ? accentColor
                              : '#9499A6',
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Streamed Response Box */}
                <pre className="min-h-[168px] whitespace-pre-wrap rounded-lg border border-[#1E2230] bg-[#0B0D13] p-3 font-mono text-[11.5px] leading-relaxed text-[#C8CCD6]">
                  {col.waitingTtft ? (
                    <span className="text-[#636875]">Awaiting first token...</span>
                  ) : (
                    <>
                      {col.text}
                      {!col.done && (
                        <span
                          className="ml-0.5 inline-block h-3.5 w-1.5 align-middle"
                          style={{ backgroundColor: accentColor }}
                        />
                      )}
                    </>
                  )}
                </pre>
              </div>
            </div>
          );
        })}
      </div>

      {/* Blind/Informed Voting Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6] tabular-nums">
          <Scale className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
          <span>
            Session Tally: A ({voteSummary.a}) · Tie ({voteSummary.t}) · B ({voteSummary.b})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'A', label: 'Vote A' },
              { id: 'tie', label: 'Tie' },
              { id: 'B', label: 'Vote B' },
            ] as const
          ).map((btn) => {
            const active = currentVote === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setScenarioVote(btn.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'border-[#22C55E]/60 bg-[#22C55E]/15 text-[#22C55E]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#3B82F6] hover:text-[#ECEEF2]'
                }`}
              >
                {active ? (
                  <Check className="h-3 w-3" strokeWidth={1.5} />
                ) : (
                  <Zap className="h-3 w-3 opacity-60" strokeWidth={1.5} />
                )}
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
