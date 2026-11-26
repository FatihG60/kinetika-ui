import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Loader2, Play, Radio, Terminal } from 'lucide-react';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface ApiEndpointPreset {
  label: string;
  method: HttpMethod;
  path: string;
  body: string;
}

export interface ApiRequestPlaygroundProps {
  /** Initial / controlled HTTP method */
  defaultMethod?: HttpMethod;
  /** Initial / controlled endpoint path */
  defaultPath?: string;
  /** Deterministic simulated round-trip latency in milliseconds */
  simulatedLatencyMs?: number;
  /** Default visibility of response headers tab or strip */
  showHeaders?: boolean;
  /** Accent color for active dispatch button and highlights */
  accentColor?: string;
  /** Incrementing key that replays the simulated network request */
  replayKey?: number;
  /** Optional outer utility classes */
  className?: string;
}

export const DEFAULT_API_PRESETS: ApiEndpointPreset[] = [
  {
    label: 'Canary Rollout',
    method: 'POST',
    path: '/v1/deployments/canary',
    body: '{\n  "service": "edge-router",\n  "revision": "rev-4821",\n  "weightPct": 15\n}',
  },
  {
    label: 'Cluster Health',
    method: 'GET',
    path: '/v1/clusters/iad-prod-04/health',
    body: '',
  },
  {
    label: 'Update Weights',
    method: 'PATCH',
    path: '/v1/routing/weights',
    body: '{\n  "primaryPool": 85,\n  "canaryPool": 15,\n  "drainGraceMs": 1500\n}',
  },
  {
    label: 'Missing Route',
    method: 'GET',
    path: '/v1/unknown/probe',
    body: '',
  },
];

interface SimulatedResponse {
  status: number;
  statusText: string;
  latencyMs: number;
  sizeBytes: number;
  headers: Record<string, string>;
  bodyJson: string;
}

const METHOD_BADGE_COLORS: Record<HttpMethod, string> = {
  GET: 'text-[#22C55E] border-[#22C55E]/30 bg-[#22C55E]/10',
  POST: 'text-[#60A5FA] border-[#3B82F6]/30 bg-[#3B82F6]/10',
  PATCH: 'text-[#FBBF24] border-[#F59E0B]/30 bg-[#F59E0B]/10',
  PUT: 'text-[#60A5FA] border-[#60A5FA]/30 bg-[#60A5FA]/10',
  DELETE: 'text-[#F87171] border-[#EF4444]/30 bg-[#EF4444]/10',
};

function hashDeterministic(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildDeterministicResponse(
  method: HttpMethod,
  path: string,
  rawBody: string,
  baseLatencyMs: number,
  dispatchCount: number,
): SimulatedResponse {
  const cleanPath = path.trim() || '/v1/clusters/health';
  const seed = hashDeterministic(`${method}:${cleanPath}:${rawBody}:${dispatchCount}`);
  const jitter = (seed % 19) - 9;
  const latencyMs = Math.max(20, Math.round(baseLatencyMs + jitter));
  const requestId = `req_${(seed % 0xffffff).toString(16).padStart(6, '0')}`;

  const needsBody = method === 'POST' || method === 'PATCH' || method === 'PUT';
  let parsedBody: unknown = null;
  let bodyError: string | null = null;

  if (needsBody && rawBody.trim().length > 0) {
    try {
      parsedBody = JSON.parse(rawBody);
    } catch (err) {
      bodyError = err instanceof Error ? err.message : 'Invalid JSON payload';
    }
  }

  let status = 200;
  let statusText = 'OK';
  let payload: Record<string, unknown>;

  if (bodyError) {
    status = 400;
    statusText = 'Bad Request';
    payload = {
      ok: false,
      error: {
        code: 'INVALID_JSON_BODY',
        message: bodyError,
        path: cleanPath,
      },
      requestId,
    };
  } else if (cleanPath.includes('unknown') || cleanPath.includes('404')) {
    status = 404;
    statusText = 'Not Found';
    payload = {
      ok: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: `No handler registered for ${method} ${cleanPath}`,
      },
      requestId,
    };
  } else if (method === 'POST') {
    status = 201;
    statusText = 'Created';
    payload = {
      ok: true,
      deploymentId: `dep_${((seed >> 4) % 9000 + 1000).toString()}`,
      path: cleanPath,
      acceptedPayload: parsedBody ?? {},
      state: 'ROLLING_CANARY',
      requestId,
    };
  } else if (method === 'DELETE') {
    status = 200;
    statusText = 'OK';
    payload = {
      ok: true,
      deleted: true,
      resource: cleanPath,
      drainedSockets: 48 + (seed % 12),
      requestId,
    };
  } else if (method === 'PATCH' || method === 'PUT') {
    status = 200;
    statusText = 'OK';
    payload = {
      ok: true,
      updated: true,
      path: cleanPath,
      applied: parsedBody ?? {},
      revision: `rev-${4820 + (dispatchCount % 9)}`,
      requestId,
    };
  } else {
    payload = {
      ok: true,
      path: cleanPath,
      cluster: 'iad-prod-04',
      status: 'HEALTHY',
      nodesOnline: 12,
      p99LatencyMs: 38 + (seed % 11),
      requestId,
    };
  }

  const bodyJson = JSON.stringify(payload, null, 2);
  const headers: Record<string, string> = {
    'content-type': 'application/json; charset=utf-8',
    'x-request-id': requestId,
    'x-edge-pop': 'IAD-04',
    'x-ratelimit-remaining': String(995 - (dispatchCount % 50)),
    'cache-control': method === 'GET' && status === 200 ? 'max-age=30, stale-while-revalidate=60' : 'no-store',
  };

  return {
    status,
    statusText,
    latencyMs,
    sizeBytes: bodyJson.length,
    headers,
    bodyJson,
  };
}

export const ApiRequestPlayground: React.FC<ApiRequestPlaygroundProps> = ({
  defaultMethod = 'POST',
  defaultPath = '/v1/deployments/canary',
  simulatedLatencyMs = 140,
  showHeaders = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const safeLatency = Math.max(40, Math.min(1200, Number.isFinite(simulatedLatencyMs) ? simulatedLatencyMs : 140));
  const [method, setMethod] = useState<HttpMethod>(defaultMethod);
  const [path, setPath] = useState<string>(defaultPath);
  const [requestBody, setRequestBody] = useState<string>(DEFAULT_API_PRESETS[0].body);
  const [reqTab, setReqTab] = useState<'body' | 'headers'>('body');
  const [resTab, setResTab] = useState<'body' | 'headers'>('body');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [dispatchCount, setDispatchCount] = useState<number>(1);
  const [response, setResponse] = useState<SimulatedResponse>(() =>
    buildDeterministicResponse(defaultMethod, defaultPath, DEFAULT_API_PRESETS[0].body, safeLatency, 1),
  );
  const [copiedRes, setCopiedRes] = useState<boolean>(false);

  const sendTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const dispatchCountRef = useRef<number>(1);

  const triggerRequest = useCallback(
    (nextMethod: HttpMethod, nextPath: string, nextBody: string) => {
      if (sendTimerRef.current !== null) {
        window.clearTimeout(sendTimerRef.current);
      }
      setIsSending(true);
      const nextCount = dispatchCountRef.current + 1;
      dispatchCountRef.current = nextCount;
      setDispatchCount(nextCount);

      const previewRes = buildDeterministicResponse(
        nextMethod,
        nextPath,
        nextBody,
        safeLatency,
        nextCount,
      );

      sendTimerRef.current = window.setTimeout(() => {
        setResponse(previewRes);
        setIsSending(false);
        sendTimerRef.current = null;
      }, Math.min(480, Math.max(90, Math.round(safeLatency * 0.85))));
    },
    [safeLatency],
  );

  useEffect(() => {
    setMethod(defaultMethod);
    setPath(defaultPath);
    setResponse(buildDeterministicResponse(defaultMethod, defaultPath, requestBody, safeLatency, dispatchCountRef.current));
  }, [defaultMethod, defaultPath, safeLatency]);

  useEffect(() => {
    if (replayKey > 0) {
      triggerRequest(method, path, requestBody);
    }
  }, [replayKey]);

  useEffect(() => {
    return () => {
      if (sendTimerRef.current !== null) window.clearTimeout(sendTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const selectPreset = useCallback(
    (preset: ApiEndpointPreset) => {
      setMethod(preset.method);
      setPath(preset.path);
      setRequestBody(preset.body);
      triggerRequest(preset.method, preset.path, preset.body);
    },
    [triggerRequest],
  );

  const handleFormatJson = useCallback(() => {
    if (!requestBody.trim()) return;
    try {
      const parsed = JSON.parse(requestBody);
      setRequestBody(JSON.stringify(parsed, null, 2));
    } catch {
      // Leave invalid JSON untouched so user can inspect the 400 error
    }
  }, [requestBody]);

  const handleCopyResponse = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(response.bodyJson);
    } catch {
      // Clipboard unavailable
    }
    setCopiedRes(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedRes(false), 1400);
  }, [response.bodyJson]);

  const statusColorClass =
    response.status >= 400
      ? 'border-[#EF4444]/35 bg-[#EF4444]/10 text-[#F87171]'
      : 'border-[#22C55E]/35 bg-[#22C55E]/10 text-[#22C55E]';

  const requestHeaders = useMemo(
    () => [
      { key: 'Accept', value: 'application/json' },
      { key: 'Content-Type', value: 'application/json' },
      { key: 'X-Kinetika-Client', value: 'studio-playground/2.0' },
    ],
    [],
  );

  return (
    <div
      className={`w-full max-w-3xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] shadow-2xl ${className}`}
    >
      {/* Header + Quick Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#161922] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4" style={{ color: accentColor }} strokeWidth={1.6} />
          <span className="text-[12.5px] font-semibold text-[#ECEEF2]">API Request Playground</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DEFAULT_API_PRESETS.map((preset) => {
            const active = preset.method === method && preset.path === path;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => selectPreset(preset)}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#ECEEF2]'
                    : 'border-[#2A2F40] bg-[#0F1117] text-[#9499A6] hover:text-[#ECEEF2]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* URL & Method Bar */}
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 border-b border-[#1E2230] bg-[#0C0E14] px-4 py-3">
        <select
          aria-label="HTTP method"
          value={method}
          onChange={(e) => setMethod(e.target.value as HttpMethod)}
          className={`h-8 rounded-md border px-2.5 font-mono text-[11.5px] font-semibold outline-none cursor-pointer ${METHOD_BADGE_COLORS[method]}`}
        >
          {(['GET', 'POST', 'PATCH', 'PUT', 'DELETE'] as HttpMethod[]).map((m) => (
            <option key={m} value={m} className="bg-[#161922] text-[#ECEEF2]">
              {m}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          aria-label="Endpoint path"
          placeholder="/v1/deployments/canary"
          className="h-8 min-w-0 flex-1 rounded-md border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[12px] text-[#ECEEF2] outline-none transition-colors focus:border-[#3B82F6]"
        />

        <button
          type="button"
          onClick={() => triggerRequest(method, path, requestBody)}
          disabled={isSending}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3.5 text-[12px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
          style={{ backgroundColor: accentColor }}
        >
          {isSending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current" strokeWidth={1.5} />
          )}
          <span>{isSending ? 'Sending' : 'Send'}</span>
        </button>
      </div>

      {/* Split Request / Response Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#1E2230]">
        {/* Request Panel */}
        <div className="flex flex-col bg-[#0A0B0E]">
          <div className="flex items-center justify-between border-b border-[#1E2230] bg-[#11141C] px-3 py-1.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setReqTab('body')}
                className={`text-[11px] font-medium cursor-pointer ${
                  reqTab === 'body' ? 'text-[#ECEEF2]' : 'text-[#636875] hover:text-[#9499A6]'
                }`}
              >
                Request Body
              </button>
              <button
                type="button"
                onClick={() => setReqTab('headers')}
                className={`text-[11px] font-medium cursor-pointer ${
                  reqTab === 'headers' ? 'text-[#ECEEF2]' : 'text-[#636875] hover:text-[#9499A6]'
                }`}
              >
                Headers ({requestHeaders.length})
              </button>
            </div>
            {reqTab === 'body' && (
              <button
                type="button"
                onClick={handleFormatJson}
                className="font-mono text-[10px] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
              >
                Format JSON
              </button>
            )}
          </div>

          <div className="h-[220px] p-3">
            {reqTab === 'body' ? (
              method === 'GET' || method === 'DELETE' ? (
                <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-[#1E2230] bg-[#0F1117]/60 p-4 text-center">
                  <Terminal className="mb-2 h-4 w-4 text-[#636875]" strokeWidth={1.5} />
                  <p className="font-mono text-[11px] text-[#9499A6]">
                    {method} requests do not require a JSON payload
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#636875]">
                    Switch to POST/PATCH or pick a preset above
                  </p>
                </div>
              ) : (
                <textarea
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                  spellCheck={false}
                  aria-label="Request JSON body"
                  className="h-full w-full resize-none rounded-lg border border-[#1E2230] bg-[#0F1117] p-2.5 font-mono text-[11.5px] leading-relaxed text-[#ECEEF2] outline-none focus:border-[#3B82F6]"
                />
              )
            ) : (
              <div className="space-y-1.5 font-mono text-[11px]">
                {requestHeaders.map((h) => (
                  <div
                    key={h.key}
                    className="flex items-center justify-between gap-2 rounded border border-[#1E2230] bg-[#0F1117] px-2.5 py-1.5"
                  >
                    <span className="text-[#9499A6]">{h.key}</span>
                    <span className="truncate text-[#ECEEF2]">{h.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Response Panel */}
        <div className="flex flex-col bg-[#0A0B0E]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#11141C] px-3 py-1.5">
            <div className="flex items-center gap-2">
              <span
                className={`rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${statusColorClass}`}
              >
                {response.status} {response.statusText}
              </span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#9499A6]">
                {response.latencyMs} ms
              </span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#636875]">
                {response.sizeBytes} B
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setResTab('body')}
                className={`text-[11px] font-medium cursor-pointer ${
                  resTab === 'body' ? 'text-[#ECEEF2]' : 'text-[#636875] hover:text-[#9499A6]'
                }`}
              >
                JSON
              </button>
              {showHeaders && (
                <button
                  type="button"
                  onClick={() => setResTab('headers')}
                  className={`text-[11px] font-medium cursor-pointer ${
                    resTab === 'headers' ? 'text-[#ECEEF2]' : 'text-[#636875] hover:text-[#9499A6]'
                  }`}
                >
                  Headers
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyResponse}
                aria-label="Copy response body"
                className="inline-flex h-5 items-center gap-1 rounded border border-[#2A2F40] bg-[#161922] px-1.5 font-mono text-[10px] text-[#9499A6] hover:text-[#ECEEF2] cursor-pointer"
              >
                {copiedRes ? (
                  <Check className="h-3 w-3 text-[#22C55E]" strokeWidth={1.75} />
                ) : (
                  <Copy className="h-3 w-3" strokeWidth={1.6} />
                )}
              </button>
            </div>
          </div>

          <div className="h-[220px] overflow-auto p-3">
            {isSending ? (
              <div className="flex h-full items-center justify-center font-mono text-[11px] text-[#9499A6]">
                Dispatching simulated request #{dispatchCount}...
              </div>
            ) : resTab === 'headers' && showHeaders ? (
              <div className="space-y-1.5 font-mono text-[11px]">
                {Object.entries(response.headers).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between gap-2 rounded border border-[#1E2230] bg-[#0F1117] px-2.5 py-1.5"
                  >
                    <span className="shrink-0 text-[#60A5FA]">{k}</span>
                    <span className="truncate text-[#ECEEF2]">{v}</span>
                  </div>
                ))}
              </div>
            ) : (
              <pre className="m-0 font-mono text-[11.5px] leading-relaxed text-[#ECEEF2]">
                {response.bodyJson}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
