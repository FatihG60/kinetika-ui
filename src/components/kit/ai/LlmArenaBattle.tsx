import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Clock,
  Cpu,
  Eye,
  EyeOff,
  RotateCcw,
  Scale,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';

export type ArenaVoteChoice = 'A' | 'B' | 'tie';

export interface ArenaModelSpec {
  id: string;
  name: string;
  provider: string;
  baseElo: number;
  ttftMs: number;
  tps: number;
  response: string;
}

export interface ArenaMatchup {
  id: string;
  domain: string;
  prompt: string;
  modelA: ArenaModelSpec;
  modelB: ArenaModelSpec;
}

export interface LlmArenaBattleProps {
  /** Playback speed multiplier for synchronized token streaming (0.5 to 2.5) */
  streamSpeed?: number;
  /** Masks model identities until the user casts a vote */
  blindMode?: boolean;
  /** Shows TTFT, tokens/sec, and token count telemetry badges */
  showTelemetry?: boolean;
  /** Primary highlight color for active borders, carets, and controls */
  accentColor?: string;
  /** Incrementing key to reset and replay the current matchup stream */
  replayKey?: number;
  /** Optional utility classes applied to the outer arena frame */
  className?: string;
}

interface VoteRecord {
  choice: ArenaVoteChoice;
  deltaA: number;
  deltaB: number;
}

const ARENA_MATCHUPS: ArenaMatchup[] = [
  {
    id: 'lockfree-ring',
    domain: 'Systems / Rust',
    prompt:
      'Implement a lock-free single-producer single-consumer (SPSC) ring buffer push/pop memory ordering contract.',
    modelA: {
      id: 'claude-37-sonnet',
      name: 'Claude 3.7 Sonnet',
      provider: 'Anthropic',
      baseElo: 1348,
      ttftMs: 175,
      tps: 96,
      response: [
        'Use Acquire/Release pairs so the payload write happens-before head publication:',
        '',
        'pub fn try_push(&self, val: T) -> Result<(), T> {',
        '  let head = self.head.load(Ordering::Relaxed);',
        '  let tail = self.tail.load(Ordering::Acquire);',
        '  if head.wrapping_sub(tail) == CAP { return Err(val); }',
        '  unsafe { (*self.buf[head & MASK].get()).write(val); }',
        '  self.head.store(head.wrapping_add(1), Ordering::Release);',
        '  Ok(())',
        '}',
        '',
        'Pad head and tail with CachePadded<AtomicUsize> to prevent false sharing.',
      ].join('\n'),
    },
    modelB: {
      id: 'deepseek-r1',
      name: 'DeepSeek-R1',
      provider: 'DeepSeek',
      baseElo: 1336,
      ttftMs: 280,
      tps: 78,
      response: [
        'An SPSC ring buffer requires only one atomic store per side:',
        '',
        '1. Producer reads head (Relaxed) and tail (Acquire).',
        '2. Writes slot[head & mask], then stores head + 1 (Release).',
        '3. Consumer reads tail (Relaxed) and head (Acquire).',
        '4. Reads slot[tail & mask], then stores tail + 1 (Release).',
        '',
        'Avoid SeqCst here—Acquire/Release avoids full MFENCE stalls on x86_64/ARM64.',
      ].join('\n'),
    },
  },
  {
    id: 'rate-limiter-lua',
    domain: 'Distributed / Redis',
    prompt:
      'Write an atomic Redis Lua token-bucket rate limiter that prevents burst drift across multiple API nodes.',
    modelA: {
      id: 'gpt-45-turbo',
      name: 'GPT-4.5 Preview',
      provider: 'OpenAI',
      baseElo: 1352,
      ttftMs: 210,
      tps: 84,
      response: [
        'Use redis.call("TIME") inside Lua instead of client wall-clock timestamps:',
        '',
        'local now = tonumber(redis.call("TIME")[1])',
        'local b = redis.call("HMGET", KEYS[1], "tokens", "ts")',
        'local tokens = math.min(cap, (tonumber(b[1]) or cap) + (now - (tonumber(b[2]) or now)) * rate)',
        'if tokens < cost then return {0, tokens} end',
        'redis.call("HSET", KEYS[1], "tokens", tokens - cost, "ts", now)',
        'redis.call("EXPIRE", KEYS[1], ttl)',
        'return {1, tokens - cost}',
      ].join('\n'),
    },
    modelB: {
      id: 'gemini-25-pro',
      name: 'Gemini 2.5 Pro',
      provider: 'Google',
      baseElo: 1361,
      ttftMs: 145,
      tps: 118,
      response: [
        'Keep state in a single hash with microsecond TIME precision and deterministic TTL:',
        '',
        'local t = redis.call("TIME")',
        'local now_ms = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)',
        'local cur = tonumber(redis.call("HGET", KEYS[1], "tok")) or cap',
        'local last = tonumber(redis.call("HGET", KEYS[1], "ms")) or now_ms',
        'local refilled = math.min(cap, cur + ((now_ms - last) / 1000) * rate)',
        'if refilled < req then return {0, math.floor((req - refilled) / rate * 1000)} end',
        'redis.call("HMSET", KEYS[1], "tok", refilled - req, "ms", now_ms)',
        'return {1, refilled - req}',
      ].join('\n'),
    },
  },
  {
    id: 'pg-zero-downtime',
    domain: 'Databases / SQL',
    prompt:
      'Safely add a NOT NULL constraint with default validation on a 400M-row Postgres table without blocking writes.',
    modelA: {
      id: 'qwen-25-72b',
      name: 'Qwen 2.5 72B',
      provider: 'Alibaba',
      baseElo: 1294,
      ttftMs: 132,
      tps: 126,
      response: [
        'Split into three online steps to avoid an ACCESS EXCLUSIVE full-table scan:',
        '',
        '1. ALTER TABLE events ADD COLUMN region TEXT DEFAULT \'us-east-1\';',
        '2. Backfill legacy NULL rows in batches of 10k.',
        '3. ADD CONSTRAINT chk_region NOT NULL region NOT VALID;',
        '4. VALIDATE CONSTRAINT chk_region; -- takes SHARE UPDATE EXCLUSIVE only',
      ].join('\n'),
    },
    modelB: {
      id: 'llama-33-70b',
      name: 'Llama 3.3 70B',
      provider: 'Meta',
      baseElo: 1288,
      ttftMs: 158,
      tps: 112,
      response: [
        'Use NOT VALID + VALIDATE CONSTRAINT so concurrent INSERT/UPDATE stay unblocked:',
        '',
        'ALTER TABLE events ADD CONSTRAINT events_region_nn',
        '  CHECK (region IS NOT NULL) NOT VALID;',
        'ALTER TABLE events VALIDATE CONSTRAINT events_region_nn;',
        '',
        'On PostgreSQL 12+, once validated, promoting to SET NOT NULL skips the table scan.',
      ].join('\n'),
    },
  },
  {
    id: 'wgsl-reduction',
    domain: 'GPU / WebGPU',
    prompt:
      'Fix bank conflicts and warp divergence in a 256-thread WGSL workgroup parallel sum reduction.',
    modelA: {
      id: 'o3-mini-high',
      name: 'o3-mini (high)',
      provider: 'OpenAI',
      baseElo: 1344,
      ttftMs: 245,
      tps: 102,
      response: [
        'Use sequential addressing (`stride >>= 1`) instead of interleaved `%` indexing:',
        '',
        'var<workgroup> tile: array<f32, 256>;',
        'for (var s = 128u; s > 0u; s >>= 1u) {',
        '  if (lid < s) { tile[lid] += tile[lid + s]; }',
        '  workgroupBarrier();',
        '}',
        '',
        'Sequential stride eliminates shared-memory 32-way bank conflicts.',
      ].join('\n'),
    },
    modelB: {
      id: 'claude-35-haiku',
      name: 'Claude 3.5 Haiku',
      provider: 'Anthropic',
      baseElo: 1272,
      ttftMs: 98,
      tps: 148,
      response: [
        'Replace modulo stride with halved sequential offsets + uniform barrier placement:',
        '',
        'tile[lid] = input[gid];',
        'workgroupBarrier();',
        'for (var offset = 128u; offset > 0u; offset = offset >> 1u) {',
        '  if (lid < offset) { tile[lid] = tile[lid] + tile[lid + offset]; }',
        '  workgroupBarrier();',
        '}',
        'Keep workgroupBarrier() outside the `if (lid < offset)` branch for WGSL uniformity.',
      ].join('\n'),
    },
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function computeEloDelta(eloA: number, eloB: number, choice: ArenaVoteChoice): { deltaA: number; deltaB: number } {
  const k = 24;
  const expectedA = 1 / (1 + 10 ** ((eloB - eloA) / 400));
  const scoreA = choice === 'A' ? 1 : choice === 'B' ? 0 : 0.5;
  const deltaA = Math.round(k * (scoreA - expectedA));
  return { deltaA, deltaB: -deltaA };
}

export const LlmArenaBattle: React.FC<LlmArenaBattleProps> = ({
  streamSpeed = 1.0,
  blindMode = true,
  showTelemetry = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeSpeed = clamp(streamSpeed, 0.5, 2.5);

  const [matchupIdx, setMatchupIdx] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);
  const [localReplay, setLocalReplay] = useState<number>(0);
  const [votes, setVotes] = useState<Record<string, VoteRecord>>({});

  const [charsA, setCharsA] = useState<number>(0);
  const [charsB, setCharsB] = useState<number>(0);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [doneA, setDoneA] = useState<boolean>(false);
  const [doneB, setDoneB] = useState<boolean>(false);

  const matchup = ARENA_MATCHUPS[matchupIdx] ?? ARENA_MATCHUPS[0];

  const simRef = useRef<{
    elapsedMs: number;
    charsA: number;
    charsB: number;
    doneA: boolean;
    doneB: boolean;
  }>({
    elapsedMs: 0,
    charsA: 0,
    charsB: 0,
    doneA: false,
    doneB: false,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resetStream = useCallback(() => {
    const lenA = matchup.modelA.response.length;
    const lenB = matchup.modelB.response.length;

    if (reducedMotion) {
      const fullMs = Math.max(
        matchup.modelA.ttftMs + (lenA / (matchup.modelA.tps * 4)) * 1000,
        matchup.modelB.ttftMs + (lenB / (matchup.modelB.tps * 4)) * 1000,
      );
      simRef.current = {
        elapsedMs: fullMs,
        charsA: lenA,
        charsB: lenB,
        doneA: true,
        doneB: true,
      };
      setElapsedMs(Math.round(fullMs));
      setCharsA(lenA);
      setCharsB(lenB);
      setDoneA(true);
      setDoneB(true);
      return;
    }

    simRef.current = {
      elapsedMs: 0,
      charsA: 0,
      charsB: 0,
      doneA: false,
      doneB: false,
    };
    setElapsedMs(0);
    setCharsA(0);
    setCharsB(0);
    setDoneA(false);
    setDoneB(false);
  }, [matchup, reducedMotion]);

  useEffect(() => {
    resetStream();
  }, [matchup.id, replayKey, localReplay, resetStream]);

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

    const charsPerSecA = matchup.modelA.tps * 4.0;
    const charsPerSecB = matchup.modelB.tps * 4.0;
    const lenA = matchup.modelA.response.length;
    const lenB = matchup.modelB.response.length;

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

      const activeSecA = Math.max(0, (sim.elapsedMs - matchup.modelA.ttftMs) / 1000);
      const activeSecB = Math.max(0, (sim.elapsedMs - matchup.modelB.ttftMs) / 1000);

      const nextA = Math.min(lenA, Math.floor(activeSecA * charsPerSecA));
      const nextB = Math.min(lenB, Math.floor(activeSecB * charsPerSecB));

      sim.charsA = nextA;
      sim.charsB = nextB;
      sim.doneA = nextA >= lenA;
      sim.doneB = nextB >= lenB;

      setElapsedMs(Math.round(sim.elapsedMs));
      setCharsA(nextA);
      setCharsB(nextB);
      if (sim.doneA) setDoneA(true);
      if (sim.doneB) setDoneB(true);

      if (!sim.doneA || !sim.doneB) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [matchup, safeSpeed, reducedMotion, replayKey, localReplay]);

  const currentVote = votes[matchup.id] ?? null;
  const identitiesRevealed = !blindMode || currentVote !== null;

  const handleVote = (choice: ArenaVoteChoice) => {
    const { deltaA, deltaB } = computeEloDelta(
      matchup.modelA.baseElo,
      matchup.modelB.baseElo,
      choice,
    );
    setVotes((prev) => ({
      ...prev,
      [matchup.id]: { choice, deltaA, deltaB },
    }));
  };

  const handleNextMatchup = () => {
    setMatchupIdx((prev) => (prev + 1) % ARENA_MATCHUPS.length);
  };

  const handleReplay = () => {
    setLocalReplay((r) => r + 1);
  };

  const arenaSummary = useMemo(() => {
    const entries = Object.values(votes);
    return {
      completed: entries.length,
      total: ARENA_MATCHUPS.length,
    };
  }, [votes]);

  const columns = [
    {
      side: 'A' as const,
      model: matchup.modelA,
      chars: charsA,
      done: doneA,
      waitingTtft: elapsedMs < matchup.modelA.ttftMs && !doneA,
      delta: currentVote?.deltaA ?? 0,
    },
    {
      side: 'B' as const,
      model: matchup.modelB,
      chars: charsB,
      done: doneB,
      waitingTtft: elapsedMs < matchup.modelB.ttftMs && !doneB,
      delta: currentVote?.deltaB ?? 0,
    },
  ];

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Arena Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <Swords className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                LLM Blind Arena
              </span>
              <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[10px] text-[#9499A6] tabular-nums">
                Matchup {matchupIdx + 1}/{ARENA_MATCHUPS.length}
              </span>
              <span
                className="inline-flex items-center gap-1 rounded border px-1.5 py-[1px] font-mono text-[10px]"
                style={{
                  borderColor: identitiesRevealed ? '#22C55E55' : '#2A2F40',
                  backgroundColor: identitiesRevealed ? '#22C55E14' : '#161922',
                  color: identitiesRevealed ? '#22C55E' : '#9499A6',
                }}
              >
                {identitiesRevealed ? (
                  <>
                    <Eye className="h-2.5 w-2.5" strokeWidth={1.5} />
                    <span>Revealed</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-2.5 w-2.5" strokeWidth={1.5} />
                    <span>Blind Eval</span>
                  </>
                )}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[#636875]">
              Vote to reveal model identities &amp; compute live Elo delta ({arenaSummary.completed}/{arenaSummary.total} voted)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay current matchup stream"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2A2F40] bg-[#161922] px-2 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3B82F6] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            <span>Replay</span>
          </button>
          <button
            type="button"
            onClick={handleNextMatchup}
            className="inline-flex h-7 items-center gap-1 rounded-md border px-2.5 font-mono text-[10.5px] font-medium text-[#ECEEF2] transition-colors cursor-pointer"
            style={{
              borderColor: `${accentColor}88`,
              backgroundColor: `${accentColor}1E`,
            }}
          >
            <span>Next Matchup</span>
            <ArrowRight className="h-3 w-3" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Prompt Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0A0B0E] px-4 py-2.5">
        <div className="flex items-baseline gap-2 text-[12px]">
          <span className="shrink-0 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] uppercase tracking-wider text-[#9499A6]">
            {matchup.domain}
          </span>
          <span className="text-[#ECEEF2]">{matchup.prompt}</span>
        </div>
        <span className="font-mono text-[10px] text-[#636875] tabular-nums">
          {safeSpeed.toFixed(2)}x stream
        </span>
      </div>

      {/* Side-by-Side Contenders */}
      <div className="grid grid-cols-1 divide-y divide-[#1E2230] md:grid-cols-2 md:divide-x md:divide-y-0">
        {columns.map((col) => {
          const isWinner = currentVote?.choice === col.side;
          const isTie = currentVote?.choice === 'tie';
          const tokens = Math.max(0, Math.ceil(col.chars / 4));
          const progressPct = Math.round((col.chars / col.model.response.length) * 100);
          const updatedElo = col.model.baseElo + col.delta;

          return (
            <div
              key={col.side}
              className="flex flex-col p-4 transition-colors"
              style={
                isWinner
                  ? { backgroundColor: '#22C55E0A' }
                  : isTie
                    ? { backgroundColor: `${accentColor}0A` }
                    : undefined
              }
            >
              {/* Identity Header */}
              <div className="flex items-center justify-between gap-2 pb-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded border font-mono text-[10.5px] font-semibold"
                    style={{
                      borderColor: isWinner ? '#22C55E' : '#2A2F40',
                      backgroundColor: isWinner ? '#22C55E20' : '#161922',
                      color: isWinner ? '#22C55E' : '#ECEEF2',
                    }}
                  >
                    {col.side}
                  </span>

                  {identitiesRevealed ? (
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-[12.5px] font-semibold text-[#ECEEF2]">
                        {col.model.name}
                      </span>
                      <span className="shrink-0 rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] text-[#9499A6]">
                        {col.model.provider}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12.5px] font-semibold text-[#ECEEF2]">
                        Model {col.side}
                      </span>
                      <span className="rounded border border-[#2A2F40] bg-[#161922] px-1.5 py-[1px] font-mono text-[9.5px] text-[#636875]">
                        Hidden Identity
                      </span>
                    </div>
                  )}
                </div>

                {currentVote ? (
                  <span
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums"
                    style={{
                      borderColor:
                        col.delta > 0
                          ? '#22C55E55'
                          : col.delta < 0
                            ? '#EF444455'
                            : '#2A2F40',
                      backgroundColor:
                        col.delta > 0
                          ? '#22C55E14'
                          : col.delta < 0
                            ? '#EF444414'
                            : '#161922',
                      color:
                        col.delta > 0
                          ? '#22C55E'
                          : col.delta < 0
                            ? '#EF4444'
                            : '#9499A6',
                    }}
                  >
                    {isWinner && <Award className="h-3 w-3" strokeWidth={1.5} />}
                    <span>
                      {updatedElo} ({col.delta >= 0 ? `+${col.delta}` : col.delta})
                    </span>
                  </span>
                ) : (
                  <span
                    className="font-mono text-[10px] tabular-nums"
                    style={{ color: col.done ? '#22C55E' : accentColor }}
                  >
                    {col.done ? 'Complete' : col.waitingTtft ? 'TTFT...' : `${progressPct}%`}
                  </span>
                )}
              </div>

              {/* Telemetry Badges */}
              {showTelemetry && (
                <div className="mb-3 space-y-1.5 rounded-lg border border-[#1E2230] bg-[#0A0B0E] p-2.5 font-mono text-[10px] tabular-nums">
                  <div className="flex items-center justify-between text-[#9499A6]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
                      TTFT <strong className="font-medium text-[#ECEEF2]">{col.model.ttftMs}ms</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Zap className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
                      <strong className="font-medium text-[#ECEEF2]">{col.model.tps}</strong> tok/s
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#9499A6]">
                      <Cpu className="h-3 w-3 text-[#636875]" strokeWidth={1.5} />
                      {tokens} tok
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[#161922]">
                    <div
                      className="h-full rounded-full transition-[width] duration-100"
                      style={{
                        width: `${col.waitingTtft ? 6 : progressPct}%`,
                        backgroundColor: isWinner ? '#22C55E' : accentColor,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Streamed Response Surface */}
              <pre className="min-h-[188px] flex-1 whitespace-pre-wrap rounded-lg border border-[#1E2230] bg-[#0B0D13] p-3 font-mono text-[11px] leading-relaxed text-[#C8CCD6]">
                {col.waitingTtft ? (
                  <span className="text-[#636875]">Waiting for first token...</span>
                ) : (
                  <>
                    {col.model.response.slice(0, col.chars)}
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
          );
        })}
      </div>

      {/* Blind Ballot & Elo Delta Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
          <Scale className="h-3.5 w-3.5 text-[#636875]" strokeWidth={1.5} />
          {currentVote ? (
            <span className="text-[#ECEEF2]">
              Identities unlocked:{' '}
              <span className="text-[#9499A6]">
                {matchup.modelA.name} vs {matchup.modelB.name}
              </span>
            </span>
          ) : (
            <span>Cast blind vote to reveal model identities &amp; Elo impact</span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'A', label: 'A is Better' },
              { id: 'tie', label: 'Tie' },
              { id: 'B', label: 'B is Better' },
            ] as const
          ).map((btn) => {
            const active = currentVote?.choice === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleVote(btn.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'border-[#22C55E]/70 bg-[#22C55E]/15 text-[#22C55E]'
                    : 'border-[#2A2F40] bg-[#161922] text-[#9499A6] hover:border-[#3B82F6] hover:text-[#ECEEF2]'
                }`}
              >
                {active ? (
                  <Check className="h-3 w-3" strokeWidth={1.5} />
                ) : (
                  <Sparkles className="h-3 w-3 opacity-65" strokeWidth={1.5} />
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
