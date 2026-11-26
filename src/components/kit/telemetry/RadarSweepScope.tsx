import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Pause, Play, Radar, RotateCcw } from 'lucide-react';

export interface RadarContact {
  id: string;
  baseAzimuthDeg: number;
  angularSpeedDegPerSec: number;
  baseRangeFrac: number;
  radialWobbleAmp: number;
  radialWobbleFreq: number;
  velocityKts: number;
  signalDbm: number;
  classification: 'AIR' | 'NAV' | 'ORB';
}

export interface RadarSweepScopeProps {
  /** Antenna sweep rotation speed in revolutions per minute (4 to 36) */
  rpm?: number;
  /** Maximum radar display range in kilometers (40 to 240) */
  rangeKm?: number;
  /** Trailing phosphor decay sector angle in degrees (20 to 80) */
  sweepSectorDeg?: number;
  /** Toggle radial bearing spokes and concentric calibration crosshairs */
  showGrid?: boolean;
  /** Primary phosphor trace and reticle highlight color */
  accentColor?: string;
  /** Incrementing key to reset sweep azimuth and re-seed echoes */
  replayKey?: number;
  /** Optional utility classes applied to the outer radar bezel */
  className?: string;
}

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

interface ContactEchoState {
  contact: RadarContact;
  pingAzimuthRad: number;
  pingRangeFrac: number;
  brightness: number;
  trail: Array<{ azimuthRad: number; rangeFrac: number; alpha: number }>;
}

type LockedTarget =
  | { kind: 'contact'; id: string }
  | { kind: 'point'; bearingDeg: number; rangeFrac: number }
  | null;

interface HudReadout {
  sweepDeg: number;
  activeEchoes: number;
  lockedLabel: string;
  lockedBearingDeg: number | null;
  lockedRangeKm: number | null;
  lockedMeta: string;
}

const DEFAULT_CONTACTS: RadarContact[] = [
  {
    id: 'TGT-01',
    baseAzimuthDeg: 28,
    angularSpeedDegPerSec: 3.4,
    baseRangeFrac: 0.42,
    radialWobbleAmp: 0.05,
    radialWobbleFreq: 0.45,
    velocityKts: 420,
    signalDbm: -52,
    classification: 'AIR',
  },
  {
    id: 'TGT-02',
    baseAzimuthDeg: 112,
    angularSpeedDegPerSec: -2.2,
    baseRangeFrac: 0.68,
    radialWobbleAmp: 0.06,
    radialWobbleFreq: 0.35,
    velocityKts: 515,
    signalDbm: -48,
    classification: 'AIR',
  },
  {
    id: 'TGT-03',
    baseAzimuthDeg: 196,
    angularSpeedDegPerSec: 1.6,
    baseRangeFrac: 0.34,
    radialWobbleAmp: 0.04,
    radialWobbleFreq: 0.52,
    velocityKts: 285,
    signalDbm: -58,
    classification: 'NAV',
  },
  {
    id: 'TGT-04',
    baseAzimuthDeg: 254,
    angularSpeedDegPerSec: -3.1,
    baseRangeFrac: 0.81,
    radialWobbleAmp: 0.05,
    radialWobbleFreq: 0.28,
    velocityKts: 640,
    signalDbm: -63,
    classification: 'ORB',
  },
  {
    id: 'TGT-05',
    baseAzimuthDeg: 318,
    angularSpeedDegPerSec: 2.5,
    baseRangeFrac: 0.56,
    radialWobbleAmp: 0.07,
    radialWobbleFreq: 0.41,
    velocityKts: 375,
    signalDbm: -55,
    classification: 'AIR',
  },
  {
    id: 'TGT-06',
    baseAzimuthDeg: 74,
    angularSpeedDegPerSec: -1.4,
    baseRangeFrac: 0.24,
    radialWobbleAmp: 0.03,
    radialWobbleFreq: 0.6,
    velocityKts: 190,
    signalDbm: -45,
    classification: 'NAV',
  },
];

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const TWO_PI = Math.PI * 2;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function normalizeRad(rad: number): number {
  if (!Number.isFinite(rad)) return 0;
  const mod = rad % TWO_PI;
  return mod < 0 ? mod + TWO_PI : mod;
}

function parseHexRgb(hex: string, fallback: HexRgb): HexRgb {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return { r, g, b };
    }
  }
  return fallback;
}

function computeContactLivePos(
  contact: RadarContact,
  simTime: number,
): { azimuthRad: number; rangeFrac: number } {
  const azDeg = contact.baseAzimuthDeg + contact.angularSpeedDegPerSec * simTime;
  const rFrac = clamp(
    contact.baseRangeFrac +
      Math.sin(simTime * contact.radialWobbleFreq + contact.baseAzimuthDeg * 0.1) *
        contact.radialWobbleAmp,
    0.14,
    0.9,
  );
  return {
    azimuthRad: normalizeRad(azDeg * DEG_TO_RAD),
    rangeFrac: rFrac,
  };
}

function seedEchoStates(sweepRad: number, simTime: number): ContactEchoState[] {
  return DEFAULT_CONTACTS.map((contact) => {
    const pos = computeContactLivePos(contact, simTime);
    const lag = normalizeRad(sweepRad - pos.azimuthRad);
    const brightness = Math.max(0.18, Math.exp(-lag * 0.65));
    return {
      contact,
      pingAzimuthRad: pos.azimuthRad,
      pingRangeFrac: pos.rangeFrac,
      brightness,
      trail: [
        {
          azimuthRad: normalizeRad(pos.azimuthRad - contact.angularSpeedDegPerSec * DEG_TO_RAD * 0.8),
          rangeFrac: pos.rangeFrac,
          alpha: brightness * 0.45,
        },
        {
          azimuthRad: normalizeRad(pos.azimuthRad - contact.angularSpeedDegPerSec * DEG_TO_RAD * 1.6),
          rangeFrac: pos.rangeFrac,
          alpha: brightness * 0.22,
        },
      ],
    };
  });
}

export const RadarSweepScope: React.FC<RadarSweepScopeProps> = ({
  rpm = 12,
  rangeKm = 120,
  sweepSectorDeg = 50,
  showGrid = true,
  accentColor = '#3B82F6',
  replayKey = 0,
  className = '',
}) => {
  const [localRpm, setLocalRpm] = useState<number>(() => clamp(rpm, 4, 36));
  const [paused, setPaused] = useState<boolean>(false);
  const [lockedTarget, setLockedTarget] = useState<LockedTarget>({
    kind: 'contact',
    id: 'TGT-02',
  });
  const [hud, setHud] = useState<HudReadout>({
    sweepDeg: 42,
    activeEchoes: DEFAULT_CONTACTS.length,
    lockedLabel: 'TGT-02',
    lockedBearingDeg: 112,
    lockedRangeKm: 81.6,
    lockedMeta: '515 KT · -48 dBm',
  });

  useEffect(() => {
    setLocalRpm(clamp(rpm, 4, 36));
  }, [rpm]);

  const safeRangeKm = clamp(rangeKm, 40, 240);
  const safeSectorDeg = clamp(sweepSectorDeg, 20, 80);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sweepRadRef = useRef<number>(42 * DEG_TO_RAD);
  const simTimeRef = useRef<number>(0);
  const echoesRef = useRef<ContactEchoState[]>(seedEchoStates(42 * DEG_TO_RAD, 0));
  const geometryRef = useRef<{ cx: number; cy: number; radius: number }>({
    cx: 180,
    cy: 165,
    radius: 130,
  });
  const lastUiSyncRef = useRef<number>(0);

  const configRef = useRef<{
    rpm: number;
    rangeKm: number;
    sectorDeg: number;
    showGrid: boolean;
    paused: boolean;
    lockedTarget: LockedTarget;
    accentHex: string;
    accentRgb: HexRgb;
  }>({
    rpm: localRpm,
    rangeKm: safeRangeKm,
    sectorDeg: safeSectorDeg,
    showGrid,
    paused,
    lockedTarget,
    accentHex: accentColor,
    accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
  });

  useEffect(() => {
    configRef.current = {
      rpm: localRpm,
      rangeKm: safeRangeKm,
      sectorDeg: safeSectorDeg,
      showGrid,
      paused,
      lockedTarget,
      accentHex: accentColor,
      accentRgb: parseHexRgb(accentColor, { r: 59, g: 130, b: 246 }),
    };
  }, [localRpm, safeRangeKm, safeSectorDeg, showGrid, paused, lockedTarget, accentColor]);

  useEffect(() => {
    sweepRadRef.current = 42 * DEG_TO_RAD;
    simTimeRef.current = 0;
    echoesRef.current = seedEchoStates(42 * DEG_TO_RAD, 0);
  }, [replayKey]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let width = Math.max(1, container.clientWidth || 560);
    let height = Math.max(1, container.clientHeight || 330);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const reducedMotionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTime = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const renderFrame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;

      const cfg = configRef.current;
      const reduced = Boolean(reducedMotionMq?.matches);
      const { r, g, b } = cfg.accentRgb;

      const prevSweep = sweepRadRef.current;
      if (!cfg.paused && !reduced) {
        const omegaRadPerSec = (cfg.rpm / 60) * TWO_PI;
        simTimeRef.current += dt;
        sweepRadRef.current = normalizeRad(sweepRadRef.current + omegaRadPerSec * dt);
      }
      const curSweep = sweepRadRef.current;
      const simTime = simTimeRef.current;

      // Update moving contact echoes and phosphor decay
      const echoes = echoesRef.current;
      const decayPerSec = 0.24 + (cfg.rpm / 36) * 0.25;
      for (let i = 0; i < echoes.length; i++) {
        const echo = echoes[i];
        const livePos = computeContactLivePos(echo.contact, simTime);
        const prevLag = normalizeRad(prevSweep - livePos.azimuthRad);
        const curLag = normalizeRad(curSweep - livePos.azimuthRad);

        // Sweep beam just crossed contact azimuth
        if (!cfg.paused && !reduced && prevLag > Math.PI && curLag <= Math.PI) {
          echo.trail.unshift({
            azimuthRad: echo.pingAzimuthRad,
            rangeFrac: echo.pingRangeFrac,
            alpha: Math.max(0.35, echo.brightness * 0.72),
          });
          if (echo.trail.length > 4) echo.trail.pop();
          echo.pingAzimuthRad = livePos.azimuthRad;
          echo.pingRangeFrac = livePos.rangeFrac;
          echo.brightness = 1.0;
        } else if (!cfg.paused && !reduced) {
          echo.brightness = Math.max(0.12, echo.brightness - decayPerSec * dt);
        }

        for (let tIdx = 0; tIdx < echo.trail.length; tIdx++) {
          if (!cfg.paused && !reduced) {
            echo.trail[tIdx].alpha = Math.max(0, echo.trail[tIdx].alpha - decayPerSec * 0.75 * dt);
          }
        }
      }

      // Compute PPI disc geometry
      const cx = width * 0.5;
      const cy = height * 0.5;
      const radius = Math.max(64, Math.min(width, height) * 0.5 - 26);
      geometryRef.current = { cx, cy, radius };

      // Background
      ctx.fillStyle = '#07090D';
      ctx.fillRect(0, 0, width, height);

      // Outer subtle vignette
      const bgGlow = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.15);
      bgGlow.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.08)`);
      bgGlow.addColorStop(0.75, 'rgba(15, 17, 23, 0.25)');
      bgGlow.addColorStop(1, 'rgba(7, 9, 13, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      // Radar scope disc interior
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TWO_PI);
      ctx.fillStyle = '#090C12';
      ctx.fill();
      ctx.clip();

      // Concentric range rings
      const rings = 4;
      for (let i = 1; i <= rings; i++) {
        const ringR = (radius * i) / rings;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, TWO_PI);
        ctx.strokeStyle = i === rings ? 'rgba(42, 47, 64, 0.95)' : 'rgba(30, 34, 48, 0.85)';
        ctx.lineWidth = i === rings ? 1.25 : 1;
        ctx.stroke();

        // Range label on 045 deg spoke
        const kmMark = Math.round((cfg.rangeKm * i) / rings);
        if (i < rings) {
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(99, 104, 117, 0.9)';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${kmMark}`, cx + ringR * 0.707 + 4, cy - ringR * 0.707);
        }
      }

      // Grid spokes and crosshairs
      if (cfg.showGrid) {
        ctx.strokeStyle = 'rgba(30, 34, 48, 0.7)';
        ctx.lineWidth = 1;
        for (let deg = 0; deg < 180; deg += 30) {
          const rad = deg * DEG_TO_RAD;
          const dx = Math.sin(rad) * radius;
          const dy = Math.cos(rad) * radius;
          ctx.beginPath();
          ctx.moveTo(cx - dx, cy + dy);
          ctx.lineTo(cx + dx, cy - dy);
          ctx.stroke();
        }
      }

      // Primary cardinal crosshairs
      ctx.strokeStyle = 'rgba(42, 47, 64, 0.9)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - radius, cy);
      ctx.lineTo(cx + radius, cy);
      ctx.moveTo(cx, cy - radius);
      ctx.lineTo(cx, cy + radius);
      ctx.stroke();

      // Phosphor decay sweep sector
      const sectorRad = cfg.sectorDeg * DEG_TO_RAD;
      const slices = 26;
      const sliceRad = sectorRad / slices;
      for (let s = 0; s < slices; s++) {
        const frac = (s + 1) / slices;
        const startBearing = curSweep - sectorRad + s * sliceRad;
        const endBearing = startBearing + sliceRad + 0.004;
        const canvasStart = startBearing - Math.PI * 0.5;
        const canvasEnd = endBearing - Math.PI * 0.5;
        const alpha = frac * frac * 0.36;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, canvasStart, canvasEnd);
        ctx.closePath();
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      // Leading sweep beam line
      const beamX = cx + Math.sin(curSweep) * radius;
      const beamY = cy - Math.cos(curSweep) * radius;
      const beamGrad = ctx.createLinearGradient(cx, cy, beamX, beamY);
      beamGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.35)`);
      beamGrad.addColorStop(1, 'rgba(236, 238, 242, 0.95)');
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(beamX, beamY);
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Draw contact echoes & trails
      for (let i = 0; i < echoes.length; i++) {
        const echo = echoes[i];
        // Historical trails
        for (let tIdx = 0; tIdx < echo.trail.length; tIdx++) {
          const tr = echo.trail[tIdx];
          if (tr.alpha <= 0.02) continue;
          const tx = cx + Math.sin(tr.azimuthRad) * (tr.rangeFrac * radius);
          const ty = cy - Math.cos(tr.azimuthRad) * (tr.rangeFrac * radius);
          ctx.beginPath();
          ctx.arc(tx, ty, 2.2, 0, TWO_PI);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(tr.alpha * 0.5).toFixed(3)})`;
          ctx.fill();
        }

        const px = cx + Math.sin(echo.pingAzimuthRad) * (echo.pingRangeFrac * radius);
        const py = cy - Math.cos(echo.pingAzimuthRad) * (echo.pingRangeFrac * radius);

        const haloGrad = ctx.createRadialGradient(px, py, 0, px, py, 13);
        haloGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(echo.brightness * 0.65).toFixed(3)})`);
        haloGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(px, py, 13, 0, TWO_PI);
        ctx.fill();

        const isLockedContact =
          cfg.lockedTarget?.kind === 'contact' && cfg.lockedTarget.id === echo.contact.id;

        ctx.beginPath();
        ctx.arc(px, py, isLockedContact ? 3.8 : 3.0, 0, TWO_PI);
        ctx.fillStyle = isLockedContact
          ? '#ECEEF2'
          : `rgba(236, 238, 242, ${Math.min(1, 0.35 + echo.brightness * 0.65).toFixed(3)})`;
        ctx.fill();

        // Short velocity tick
        const velAngle = echo.pingAzimuthRad + (echo.contact.angularSpeedDegPerSec >= 0 ? 1.35 : -1.35);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.sin(velAngle) * 10, py - Math.cos(velAngle) * 10);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(echo.brightness * 0.7).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Callsign tag
        if (echo.brightness > 0.3 || isLockedContact) {
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.fillStyle = isLockedContact
            ? '#ECEEF2'
            : `rgba(148, 153, 166, ${Math.min(0.92, echo.brightness).toFixed(3)})`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(echo.contact.id, px + 8, py - 6);
        }
      }

      // Draw Locked Reticle (either tracking a contact or fixed waypoint coordinates)
      let lockX: number | null = null;
      let lockY: number | null = null;
      let lockedLabel = 'NONE';
      let lockedBearingDeg: number | null = null;
      let lockedRangeKm: number | null = null;
      let lockedMeta = 'CLICK SCOPE TO LOCK';

      if (cfg.lockedTarget?.kind === 'contact') {
        const lockedId = cfg.lockedTarget.id;
        const match = echoes.find((e) => e.contact.id === lockedId);
        if (match) {
          lockX = cx + Math.sin(match.pingAzimuthRad) * (match.pingRangeFrac * radius);
          lockY = cy - Math.cos(match.pingAzimuthRad) * (match.pingRangeFrac * radius);
          lockedLabel = match.contact.id;
          lockedBearingDeg = Math.round(match.pingAzimuthRad * RAD_TO_DEG * 10) / 10;
          lockedRangeKm = Math.round(match.pingRangeFrac * cfg.rangeKm * 10) / 10;
          lockedMeta = `${match.contact.velocityKts} KT · ${match.contact.signalDbm} dBm`;
        }
      } else if (cfg.lockedTarget?.kind === 'point') {
        const rad = cfg.lockedTarget.bearingDeg * DEG_TO_RAD;
        lockX = cx + Math.sin(rad) * (cfg.lockedTarget.rangeFrac * radius);
        lockY = cy - Math.cos(rad) * (cfg.lockedTarget.rangeFrac * radius);
        lockedLabel = 'WAYPOINT';
        lockedBearingDeg = Math.round(cfg.lockedTarget.bearingDeg * 10) / 10;
        lockedRangeKm = Math.round(cfg.lockedTarget.rangeFrac * cfg.rangeKm * 10) / 10;
        lockedMeta = 'MANUAL VECTOR LOCK';
      }

      if (lockX !== null && lockY !== null && Number.isFinite(lockX) && Number.isFinite(lockY)) {
        // Dashed vector from center to target
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(lockX, lockY);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        // Corner brackets reticle
        const box = 11;
        const arm = 4.5;
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        // Top-left
        ctx.moveTo(lockX - box, lockY - box + arm);
        ctx.lineTo(lockX - box, lockY - box);
        ctx.lineTo(lockX - box + arm, lockY - box);
        // Top-right
        ctx.moveTo(lockX + box - arm, lockY - box);
        ctx.lineTo(lockX + box, lockY - box);
        ctx.lineTo(lockX + box, lockY - box + arm);
        // Bottom-right
        ctx.moveTo(lockX + box, lockY + box - arm);
        ctx.lineTo(lockX + box, lockY + box);
        ctx.lineTo(lockX + box - arm, lockY + box);
        // Bottom-left
        ctx.moveTo(lockX - box + arm, lockY + box);
        ctx.lineTo(lockX - box, lockY + box);
        ctx.lineTo(lockX - box, lockY + box - arm);
        ctx.stroke();
      }

      // Origin hub dot
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, TWO_PI);
      ctx.fillStyle = cfg.accentHex;
      ctx.fill();

      ctx.restore(); // End circular disc clip

      // Outer bezel rim + degree graduation ticks
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TWO_PI);
      ctx.strokeStyle = '#2A2F40';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      for (let deg = 0; deg < 360; deg += 5) {
        const rad = deg * DEG_TO_RAD;
        const isMajor = deg % 30 === 0;
        const isMid = deg % 15 === 0;
        const tickLen = isMajor ? 7 : isMid ? 4.5 : 2.5;
        const x1 = cx + Math.sin(rad) * radius;
        const y1 = cy - Math.cos(rad) * radius;
        const x2 = cx + Math.sin(rad) * (radius + tickLen);
        const y2 = cy - Math.cos(rad) * (radius + tickLen);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = isMajor ? '#636875' : '#2A2F40';
        ctx.lineWidth = isMajor ? 1.2 : 1;
        ctx.stroke();

        if (isMajor) {
          const lx = cx + Math.sin(rad) * (radius + 16);
          const ly = cy - Math.cos(rad) * (radius + 16);
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.fillStyle = deg === 0 ? '#ECEEF2' : '#636875';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const label = deg === 0 ? 'N' : String(deg).padStart(3, '0');
          ctx.fillText(label, lx, ly);
        }
      }

      // Throttled HUD state sync (~10 Hz)
      if (now - lastUiSyncRef.current > 95) {
        lastUiSyncRef.current = now;
        const activeEchoes = echoes.filter((e) => e.brightness > 0.2).length;
        setHud({
          sweepDeg: Math.round(curSweep * RAD_TO_DEG * 10) / 10,
          activeEchoes,
          lockedLabel,
          lockedBearingDeg,
          lockedRangeKm,
          lockedMeta,
        });
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const { cx, cy, radius } = geometryRef.current;
    const dx = px - cx;
    const dy = py - cy;
    const dist = Math.hypot(dx, dy);
    if (!Number.isFinite(dist) || dist > radius) return;

    // Snap to closest echo within 24px, otherwise lock exact coordinates
    let nearestId: string | null = null;
    let nearestDist = 24;
    for (const echo of echoesRef.current) {
      const ex = cx + Math.sin(echo.pingAzimuthRad) * (echo.pingRangeFrac * radius);
      const ey = cy - Math.cos(echo.pingAzimuthRad) * (echo.pingRangeFrac * radius);
      const d = Math.hypot(px - ex, py - ey);
      if (d < nearestDist) {
        nearestDist = d;
        nearestId = echo.contact.id;
      }
    }

    if (nearestId) {
      setLockedTarget({ kind: 'contact', id: nearestId });
      return;
    }

    const bearingRad = normalizeRad(Math.atan2(dx, -dy));
    const bearingDeg = Math.round(bearingRad * RAD_TO_DEG * 10) / 10;
    const rangeFrac = clamp(dist / radius, 0.02, 0.99);
    setLockedTarget({ kind: 'point', bearingDeg, rangeFrac });
  };

  return (
    <div
      className={`w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E2230] bg-[#0F1117] text-[#ECEEF2] shadow-xl ${className}`}
    >
      {/* Top Tactical Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Radar className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} strokeWidth={1.5} />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ECEEF2]">
            PPI Tactical Scope // X-Band
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#9499A6]">
          <span>AZM {hud.sweepDeg.toFixed(1)}°</span>
          <span>RNG {safeRangeKm} KM</span>
          <span className="inline-flex items-center gap-1.5 text-[#ECEEF2]">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: paused ? '#F59E0B' : '#22C55E' }}
            />
            {hud.activeEchoes} TRK
          </span>
        </div>
      </div>

      {/* Main PPI Radar Canvas */}
      <div ref={containerRef} className="relative h-[300px] sm:h-[330px] w-full bg-[#07090D] select-none">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="block h-full w-full cursor-crosshair"
          aria-label="Plan Position Indicator tactical radar scope"
        />

        {/* Corner Coordinate Overlay */}
        <div className="pointer-events-none absolute top-3 left-3 rounded border border-[#1E2230] bg-[#0F1117]/85 px-2.5 py-1.5 font-mono text-[10px] leading-tight">
          <div className="flex items-center gap-1.5 text-[#9499A6]">
            <Crosshair className="h-3 w-3 text-[#F59E0B]" strokeWidth={1.5} />
            <span>LOCK: {hud.lockedLabel}</span>
          </div>
          <div className="mt-0.5 tabular-nums text-[#ECEEF2]">
            {hud.lockedBearingDeg !== null && hud.lockedRangeKm !== null
              ? `BRG ${hud.lockedBearingDeg.toFixed(1)}° · ${hud.lockedRangeKm.toFixed(1)} KM`
              : 'NO TARGET LOCKED'}
          </div>
          <div className="mt-0.5 text-[9.5px] text-[#636875]">{hud.lockedMeta}</div>
        </div>

        <div className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[9.5px] text-[#636875]">
          {paused ? 'SWEEP HOLD' : `SCAN ${localRpm} RPM`} · CLICK TO LOCK
        </div>
      </div>

      {/* Bottom RPM & Lock Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2230] bg-[#0B0D13] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 font-mono text-[11px] text-[#9499A6]">
            <span>SWEEP RPM</span>
            <input
              type="range"
              min={4}
              max={36}
              step={4}
              value={localRpm}
              onChange={(e) => setLocalRpm(Number(e.target.value))}
              className="studio-range w-24"
              aria-label="Radar sweep RPM"
            />
            <span className="w-12 tabular-nums text-[#ECEEF2]">{localRpm} RPM</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          {lockedTarget !== null && (
            <button
              type="button"
              onClick={() => setLockedTarget(null)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#3A4258] hover:text-[#ECEEF2] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
              <span>Clear Lock</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#161922] px-2.5 font-mono text-[11px] text-[#ECEEF2] transition-colors hover:border-[#3A4258] cursor-pointer"
          >
            {paused ? (
              <Play className="h-3 w-3" strokeWidth={1.5} />
            ) : (
              <Pause className="h-3 w-3" strokeWidth={1.5} />
            )}
            <span>{paused ? 'Scan' : 'Hold'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
