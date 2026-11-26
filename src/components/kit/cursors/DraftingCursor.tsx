import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface DraftingCursorProps {
  /** Opacity of the full-stage hairline X/Y guide axes (0.1 to 0.8) */
  lineOpacity?: number;
  /** Render calibrated CAD ruler graduation ticks along axes and borders */
  showRulerTicks?: boolean;
  /** Enable interactive drag-to-measure delta distance vector readout */
  measureOnDrag?: boolean;
  /** Accent color for crosshair target, measurement vector, and telemetry */
  accentColor?: string;
  /** Optional container ref scoping the CAD drafting guides to a stage box */
  containerRef?: React.RefObject<HTMLElement | null>;
}

export const DraftingCursor: React.FC<DraftingCursorProps> = ({
  lineOpacity = 0.35,
  showRulerTicks = true,
  measureOnDrag = true,
  accentColor = '#3B82F6',
  containerRef,
}) => {
  const [coarsePointer, setCoarsePointer] = useState<boolean>(false);
  const [visible, setVisible] = useState<boolean>(false);
  const [bounds, setBounds] = useState<{ width: number; height: number }>({
    width: 640,
    height: 420,
  });

  const hLeftRef = useRef<SVGLineElement | null>(null);
  const hRightRef = useRef<SVGLineElement | null>(null);
  const vTopRef = useRef<SVGLineElement | null>(null);
  const vBottomRef = useRef<SVGLineElement | null>(null);
  const reticleRef = useRef<SVGGElement | null>(null);
  const topMarkerRef = useRef<SVGPolygonElement | null>(null);
  const leftMarkerRef = useRef<SVGPolygonElement | null>(null);
  const hVernierRef = useRef<SVGGElement | null>(null);
  const vVernierRef = useRef<SVGGElement | null>(null);
  const coordBadgeRef = useRef<HTMLDivElement | null>(null);
  const coordTextRef = useRef<HTMLSpanElement | null>(null);

  const measureSvgRef = useRef<SVGGElement | null>(null);
  const measureDxLineRef = useRef<SVGLineElement | null>(null);
  const measureDyLineRef = useRef<SVGLineElement | null>(null);
  const measureHypLineRef = useRef<SVGLineElement | null>(null);
  const measureAnchorRef = useRef<SVGGElement | null>(null);
  const measureBadgeRef = useRef<HTMLDivElement | null>(null);
  const measureTextRef = useRef<HTMLSpanElement | null>(null);

  const propsRef = useRef({ measureOnDrag });
  propsRef.current = { measureOnDrag };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(pointer: coarse)');
    setCoarsePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setCoarsePointer(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (coarsePointer) return undefined;

    const targetContainer = containerRef?.current ?? null;
    const listenTarget: HTMLElement | Window = targetContainer ?? window;

    let width = targetContainer ? Math.max(1, targetContainer.clientWidth) : window.innerWidth;
    let height = targetContainer ? Math.max(1, targetContainer.clientHeight) : window.innerHeight;

    const syncBounds = () => {
      if (targetContainer) {
        const rect = targetContainer.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width));
        height = Math.max(1, Math.floor(rect.height));
      } else {
        width = Math.max(1, window.innerWidth);
        height = Math.max(1, window.innerHeight);
      }
      setBounds((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height },
      );
    };

    syncBounds();
    const ro = targetContainer ? new ResizeObserver(syncBounds) : null;
    if (ro && targetContainer) ro.observe(targetContainer);
    if (!targetContainer) window.addEventListener('resize', syncBounds);

    const motionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let isReduced = Boolean(motionQuery?.matches);

    const state = {
      px: width * 0.5,
      py: height * 0.5,
      active: false,
      dragging: false,
      ax: 0,
      ay: 0,
      dirty: false,
    };

    const toLocal = (clientX: number, clientY: number) => {
      if (!targetContainer) return { x: clientX, y: clientY };
      const rect = targetContainer.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const applyGeometry = () => {
      const x = state.px;
      const y = state.py;
      const gap = 11;

      if (hLeftRef.current) {
        hLeftRef.current.setAttribute('x1', '0');
        hLeftRef.current.setAttribute('y1', y.toFixed(1));
        hLeftRef.current.setAttribute('x2', Math.max(0, x - gap).toFixed(1));
        hLeftRef.current.setAttribute('y2', y.toFixed(1));
      }
      if (hRightRef.current) {
        hRightRef.current.setAttribute('x1', Math.min(width, x + gap).toFixed(1));
        hRightRef.current.setAttribute('y1', y.toFixed(1));
        hRightRef.current.setAttribute('x2', String(width));
        hRightRef.current.setAttribute('y2', y.toFixed(1));
      }
      if (vTopRef.current) {
        vTopRef.current.setAttribute('x1', x.toFixed(1));
        vTopRef.current.setAttribute('y1', '0');
        vTopRef.current.setAttribute('x2', x.toFixed(1));
        vTopRef.current.setAttribute('y2', Math.max(0, y - gap).toFixed(1));
      }
      if (vBottomRef.current) {
        vBottomRef.current.setAttribute('x1', x.toFixed(1));
        vBottomRef.current.setAttribute('y1', Math.min(height, y + gap).toFixed(1));
        vBottomRef.current.setAttribute('x2', x.toFixed(1));
        vBottomRef.current.setAttribute('y2', String(height));
      }

      if (reticleRef.current) {
        reticleRef.current.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
      }
      if (topMarkerRef.current) {
        topMarkerRef.current.setAttribute('transform', `translate(${x.toFixed(1)}, 0)`);
      }
      if (leftMarkerRef.current) {
        leftMarkerRef.current.setAttribute('transform', `translate(0, ${y.toFixed(1)})`);
      }
      if (hVernierRef.current) {
        hVernierRef.current.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
      }
      if (vVernierRef.current) {
        vVernierRef.current.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
      }

      if (coordBadgeRef.current && coordTextRef.current) {
        const flipX = x > width - 138;
        const flipY = y > height - 48;
        const bx = flipX ? x - 122 : x + 14;
        const by = flipY ? y - 32 : y + 14;
        coordBadgeRef.current.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
        coordTextRef.current.textContent = `X ${Math.round(x)}  Y ${Math.round(y)}`;
      }

      const dx = x - state.ax;
      const dy = y - state.ay;
      const dist = Math.hypot(dx, dy);
      const showMeasure = propsRef.current.measureOnDrag && state.dragging && dist >= 4;

      if (measureSvgRef.current) {
        measureSvgRef.current.style.opacity = showMeasure ? '1' : '0';
      }
      if (measureBadgeRef.current) {
        measureBadgeRef.current.style.opacity = showMeasure ? '1' : '0';
      }

      if (showMeasure) {
        if (measureDxLineRef.current) {
          measureDxLineRef.current.setAttribute('x1', state.ax.toFixed(1));
          measureDxLineRef.current.setAttribute('y1', state.ay.toFixed(1));
          measureDxLineRef.current.setAttribute('x2', x.toFixed(1));
          measureDxLineRef.current.setAttribute('y2', state.ay.toFixed(1));
        }
        if (measureDyLineRef.current) {
          measureDyLineRef.current.setAttribute('x1', x.toFixed(1));
          measureDyLineRef.current.setAttribute('y1', state.ay.toFixed(1));
          measureDyLineRef.current.setAttribute('x2', x.toFixed(1));
          measureDyLineRef.current.setAttribute('y2', y.toFixed(1));
        }
        if (measureHypLineRef.current) {
          measureHypLineRef.current.setAttribute('x1', state.ax.toFixed(1));
          measureHypLineRef.current.setAttribute('y1', state.ay.toFixed(1));
          measureHypLineRef.current.setAttribute('x2', x.toFixed(1));
          measureHypLineRef.current.setAttribute('y2', y.toFixed(1));
        }
        if (measureAnchorRef.current) {
          measureAnchorRef.current.setAttribute(
            'transform',
            `translate(${state.ax.toFixed(1)}, ${state.ay.toFixed(1)})`,
          );
        }
        if (measureBadgeRef.current && measureTextRef.current) {
          const midX = Math.max(12, Math.min(width - 190, (state.ax + x) * 0.5 - 75));
          const midY = Math.max(12, Math.min(height - 34, (state.ay + y) * 0.5 - 14));
          measureBadgeRef.current.style.transform = `translate3d(${midX.toFixed(1)}px, ${midY.toFixed(
            1,
          )}px, 0)`;
          measureTextRef.current.textContent = `dx ${Math.round(dx)}  dy ${Math.round(
            dy,
          )}  ${dist.toFixed(1)} px`;
        }
      }
    };

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const _dt = Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));
      void _dt;

      if (state.dirty) {
        state.dirty = false;
        applyGeometry();
      }
    };

    const scheduleUpdate = () => {
      state.dirty = true;
      if (isReduced) {
        state.dirty = false;
        applyGeometry();
        return;
      }
      if (disposed || document.hidden || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: Event) => {
      const pe = e as PointerEvent;
      if (!Number.isFinite(pe.clientX) || !Number.isFinite(pe.clientY)) return;
      const pt = toLocal(pe.clientX, pe.clientY);
      state.px = pt.x;
      state.py = pt.y;
      if (!state.active) {
        state.active = true;
        setVisible(true);
      }
      scheduleUpdate();
    };

    const onPointerDown = (e: Event) => {
      const pe = e as PointerEvent;
      if (!Number.isFinite(pe.clientX) || !Number.isFinite(pe.clientY)) return;
      const pt = toLocal(pe.clientX, pe.clientY);
      state.px = pt.x;
      state.py = pt.y;
      state.ax = pt.x;
      state.ay = pt.y;
      state.dragging = Boolean(propsRef.current.measureOnDrag);
      state.active = true;
      setVisible(true);
      scheduleUpdate();
    };

    const clearMeasure = () => {
      if (state.dragging) {
        state.dragging = false;
        scheduleUpdate();
      }
    };

    const onPointerLeave = () => {
      state.active = false;
      state.dragging = false;
      setVisible(false);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden && state.dirty) {
        scheduleUpdate();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      isReduced = e.matches;
    };

    listenTarget.addEventListener('pointermove', onPointerMove);
    listenTarget.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', clearMeasure);
    window.addEventListener('pointercancel', clearMeasure);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery?.addEventListener('change', onMotionChange);
    if (targetContainer) {
      targetContainer.addEventListener('pointerleave', onPointerLeave);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      if (!targetContainer) window.removeEventListener('resize', syncBounds);
      listenTarget.removeEventListener('pointermove', onPointerMove);
      listenTarget.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', clearMeasure);
      window.removeEventListener('pointercancel', clearMeasure);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery?.removeEventListener('change', onMotionChange);
      if (targetContainer) {
        targetContainer.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [coarsePointer, containerRef]);

  const topTicks = useMemo(() => {
    const out: { x: number; major: boolean }[] = [];
    for (let x = 20; x < bounds.width; x += 20) {
      out.push({ x, major: x % 100 === 0 });
    }
    return out;
  }, [bounds.width]);

  const leftTicks = useMemo(() => {
    const out: { y: number; major: boolean }[] = [];
    for (let y = 20; y < bounds.height; y += 20) {
      out.push({ y, major: y % 100 === 0 });
    }
    return out;
  }, [bounds.height]);

  const vernierOffsets = useMemo(
    () => [-120, -96, -72, -48, -24, 24, 48, 72, 96, 120],
    [],
  );

  if (coarsePointer) return null;

  const safeOpacity = Number.isFinite(lineOpacity) ? Math.max(0.05, Math.min(0.9, lineOpacity)) : 0.35;
  const positioningClass = containerRef ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none z-40 overflow-hidden transition-opacity duration-150 ${positioningClass} ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <svg
        width={bounds.width}
        height={bounds.height}
        viewBox={`0 0 ${bounds.width} ${bounds.height}`}
        className="block h-full w-full"
      >
        {/* Edge calibration rulers */}
        {showRulerTicks && (
          <g stroke="#9499A6" strokeWidth={1} opacity={Math.min(0.75, safeOpacity * 1.15)}>
            {topTicks.map((t) => (
              <line
                key={`tt-${t.x}`}
                x1={t.x}
                y1={0}
                x2={t.x}
                y2={t.major ? 7 : 3.5}
              />
            ))}
            {leftTicks.map((t) => (
              <line
                key={`lt-${t.y}`}
                x1={0}
                y1={t.y}
                x2={t.major ? 7 : 3.5}
                y2={t.y}
              />
            ))}
          </g>
        )}

        {/* Sliding edge guide needles */}
        <polygon ref={topMarkerRef} points="-3.5,0 3.5,0 0,6" fill={accentColor} opacity={0.85} />
        <polygon ref={leftMarkerRef} points="0,-3.5 0,3.5 6,0" fill={accentColor} opacity={0.85} />

        {/* Full-stage hairline X/Y guide axes */}
        <g stroke="#9499A6" strokeWidth={1} opacity={safeOpacity}>
          <line ref={hLeftRef} x1={0} y1={0} x2={0} y2={0} />
          <line ref={hRightRef} x1={0} y1={0} x2={0} y2={0} />
          <line ref={vTopRef} x1={0} y1={0} x2={0} y2={0} />
          <line ref={vBottomRef} x1={0} y1={0} x2={0} y2={0} />
        </g>

        {/* Local precision vernier ticks around crosshair */}
        {showRulerTicks && (
          <g stroke={accentColor} strokeWidth={1} opacity={Math.min(0.85, safeOpacity * 1.4)}>
            <g ref={hVernierRef}>
              {vernierOffsets.map((dx) => (
                <line
                  key={`hv-${dx}`}
                  x1={dx}
                  y1={dx % 48 === 0 ? -4 : -2.2}
                  x2={dx}
                  y2={dx % 48 === 0 ? 4 : 2.2}
                />
              ))}
            </g>
            <g ref={vVernierRef}>
              {vernierOffsets.map((dy) => (
                <line
                  key={`vv-${dy}`}
                  x1={dy % 48 === 0 ? -4 : -2.2}
                  y1={dy}
                  x2={dy % 48 === 0 ? 4 : 2.2}
                  y2={dy}
                />
              ))}
            </g>
          </g>
        )}

        {/* Drag-to-measure vector overlay */}
        <g ref={measureSvgRef} style={{ opacity: 0 }}>
          <line
            ref={measureDxLineRef}
            stroke="#636875"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
          <line
            ref={measureDyLineRef}
            stroke="#636875"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
          <line
            ref={measureHypLineRef}
            stroke={accentColor}
            strokeWidth={1.5}
          />
          <g ref={measureAnchorRef}>
            <circle r={4.5} fill="#0A0B0E" stroke={accentColor} strokeWidth={1.5} />
            <circle r={1.5} fill="#ECEEF2" />
          </g>
        </g>

        {/* Center CAD crosshair reticle */}
        <g ref={reticleRef}>
          <circle r={8} fill="none" stroke={accentColor} strokeWidth={1.25} opacity={0.9} />
          <line x1={-11} y1={0} x2={-4} y2={0} stroke="#ECEEF2" strokeWidth={1.25} />
          <line x1={4} y1={0} x2={11} y2={0} stroke="#ECEEF2" strokeWidth={1.25} />
          <line x1={0} y1={-11} x2={0} y2={-4} stroke="#ECEEF2" strokeWidth={1.25} />
          <line x1={0} y1={4} x2={0} y2={11} stroke="#ECEEF2" strokeWidth={1.25} />
          <circle r={1.5} fill={accentColor} />
        </g>
      </svg>

      {/* Live coordinate badge */}
      <div
        ref={coordBadgeRef}
        className="absolute top-0 left-0 rounded border border-[#2A2F40] bg-[#0F1117]/95 px-2 py-0.5 font-mono text-[10px] whitespace-nowrap tabular-nums text-[#ECEEF2] shadow-md"
      >
        <span ref={coordTextRef}>X 0  Y 0</span>
      </div>

      {/* Interactive drag-to-measure distance pill */}
      <div
        ref={measureBadgeRef}
        className="absolute top-0 left-0 rounded border bg-[#0F1117]/95 px-2 py-0.5 font-mono text-[10px] whitespace-nowrap tabular-nums text-[#ECEEF2] shadow-md transition-opacity duration-75"
        style={{ opacity: 0, borderColor: accentColor }}
      >
        <span ref={measureTextRef} style={{ color: accentColor }}>
          dx 0  dy 0  0.0 px
        </span>
      </div>
    </div>
  );
};
