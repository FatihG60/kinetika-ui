import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { MoveHorizontal, MoveVertical } from 'lucide-react';

export type ComparisonOrientation = 'horizontal' | 'vertical';

export interface ComparisonLensProps {
  /** Optional image URL for the "before" layer */
  beforeSrc?: string;
  /** Optional image URL for the "after" layer */
  afterSrc?: string;
  /** Custom JSX content for the "before" layer (falls back to built-in wireframe blueprint) */
  beforeContent?: React.ReactNode;
  /** Custom JSX content for the "after" layer (falls back to built-in shaded architecture) */
  afterContent?: React.ReactNode;
  /** Corner badge text for the "before" layer */
  beforeLabel?: string;
  /** Corner badge text for the "after" layer */
  afterLabel?: string;
  /** Initial split percentage (0-100) */
  initialPosition?: number;
  /** Split axis orientation */
  orientation?: ComparisonOrientation;
  /** Track pointer hover without requiring click-and-drag */
  followHover?: boolean;
  /** Accent color for the divider hairline and active handle ring */
  accentColor?: string;
  /** CSS aspect-ratio value for the comparison frame */
  aspectRatio?: string;
  /** Optional outer className */
  className?: string;
}

const ISO_CX = 400;
const ISO_CY = 304;
const COS30 = 0.8660254;
const SIN30 = 0.5;

interface IsoBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

function isoPt(x: number, y: number, z: number): [number, number] {
  return [
    Number((ISO_CX + (x - y) * COS30).toFixed(2)),
    Number((ISO_CY + (x + y) * SIN30 - z).toFixed(2)),
  ];
}

function isoPts(coords: readonly [number, number, number][]): string {
  return coords.map(([x, y, z]) => isoPt(x, y, z).join(',')).join(' ');
}

function isoLine(a: [number, number, number], b: [number, number, number]) {
  const [x1, y1] = isoPt(a[0], a[1], a[2]);
  const [x2, y2] = isoPt(b[0], b[1], b[2]);
  return { x1, y1, x2, y2 };
}

function getBoxFaces(b: IsoBox) {
  return {
    top: isoPts([
      [b.x0, b.y0, b.z1],
      [b.x1, b.y0, b.z1],
      [b.x1, b.y1, b.z1],
      [b.x0, b.y1, b.z1],
    ]),
    left: isoPts([
      [b.x0, b.y1, b.z1],
      [b.x1, b.y1, b.z1],
      [b.x1, b.y1, b.z0],
      [b.x0, b.y1, b.z0],
    ]),
    right: isoPts([
      [b.x1, b.y1, b.z1],
      [b.x1, b.y0, b.z1],
      [b.x1, b.y0, b.z0],
      [b.x1, b.y1, b.z0],
    ]),
    hidden: [
      isoLine([b.x0, b.y0, b.z0], [b.x0, b.y0, b.z1]),
      isoLine([b.x0, b.y0, b.z0], [b.x0, b.y1, b.z0]),
      isoLine([b.x0, b.y0, b.z0], [b.x1, b.y0, b.z0]),
    ],
  };
}

// Shared multi-tiered architectural pavilion geometry so wireframe and render match 1:1
const PAVILION = {
  plinth: { x0: -144, x1: 144, y0: -104, y1: 104, z0: 0, z1: 14 } as IsoBox,
  stepLower: { x0: 14, x1: 86, y0: 104, y1: 126, z0: 0, z1: 7 } as IsoBox,
  stepUpper: { x0: 14, x1: 86, y0: 104, y1: 115, z0: 7, z1: 14 } as IsoBox,
  terrace: { x0: -124, x1: 124, y0: -86, y1: 86, z0: 14, z1: 26 } as IsoBox,
  atrium: { x0: -84, x1: 84, y0: -56, y1: 56, z0: 26, z1: 94 } as IsoBox,
  backColumns: [
    { x0: -110, x1: -100, y0: -76, y1: -66, z0: 26, z1: 94 },
    { x0: -5, x1: 5, y0: -76, y1: -66, z0: 26, z1: 94 },
    { x0: 100, x1: 110, y0: -76, y1: -66, z0: 26, z1: 94 },
  ] as IsoBox[],
  frontColumns: [
    { x0: -110, x1: -100, y0: 66, y1: 76, z0: 26, z1: 94 },
    { x0: -5, x1: 5, y0: 66, y1: 76, z0: 26, z1: 94 },
    { x0: 100, x1: 110, y0: 66, y1: 76, z0: 26, z1: 94 },
  ] as IsoBox[],
  mezzanine: { x0: -138, x1: 138, y0: -94, y1: 94, z0: 94, z1: 110 } as IsoBox,
  clerestory: { x0: -102, x1: 58, y0: -66, y1: 66, z0: 110, z1: 148 } as IsoBox,
  canopy: { x0: -116, x1: 72, y0: -78, y1: 78, z0: 148, z1: 160 } as IsoBox,
};

const FLOOR_GRID_STEPS_X = [-220, -176, -132, -88, -44, 0, 44, 88, 132, 176, 220];
const FLOOR_GRID_STEPS_Y = [-176, -132, -88, -44, 0, 44, 88, 132, 176];

const DefaultWireframeLayer: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const gridMinorId = `cl-wf-minor-${uid}`;
  const gridMajorId = `cl-wf-major-${uid}`;

  const plinthF = getBoxFaces(PAVILION.plinth);
  const step1F = getBoxFaces(PAVILION.stepLower);
  const step2F = getBoxFaces(PAVILION.stepUpper);
  const terraceF = getBoxFaces(PAVILION.terrace);
  const atriumF = getBoxFaces(PAVILION.atrium);
  const mezzF = getBoxFaces(PAVILION.mezzanine);
  const clereF = getBoxFaces(PAVILION.clerestory);
  const canopyF = getBoxFaces(PAVILION.canopy);

  const [ocX, ocY] = isoPt(-22, 0, 160);
  const [el0X, el0Y] = isoPt(-144, 104, 0);
  const [el1X, el1Y] = isoPt(-138, 94, 94);
  const [el2X, el2Y] = isoPt(-116, 78, 160);

  const spanStart = isoPt(-116, -98, 160);
  const spanEnd = isoPt(72, -98, 160);
  const spanAnchorA = isoPt(-116, -78, 160);
  const spanAnchorB = isoPt(72, -78, 160);
  const spanMidX = (spanStart[0] + spanEnd[0]) * 0.5;
  const spanMidY = (spanStart[1] + spanEnd[1]) * 0.5;

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#070B14] select-none">
      <svg
        viewBox="0 0 800 480"
        className="h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <pattern id={gridMinorId} width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M 16 0 L 0 0 0 16" stroke="#10182B" strokeWidth="0.75" />
          </pattern>
          <pattern id={gridMajorId} width="64" height="64" patternUnits="userSpaceOnUse">
            <rect width="64" height="64" fill={`url(#${gridMinorId})`} />
            <path d="M 64 0 L 0 0 0 64" stroke="#172440" strokeWidth="1" />
          </pattern>
        </defs>

        <rect width="800" height="480" fill="#070B14" />
        <rect width="800" height="480" fill={`url(#${gridMajorId})`} />

        {/* CAD Margin Frame & Corner Crosshairs */}
        <g stroke="#22355C" strokeWidth="1">
          <rect x="28" y="22" width="744" height="436" rx="4" strokeDasharray="6 4" />
          <path d="M 28 42 V 22 H 48 M 752 22 H 772 V 42 M 28 438 V 458 H 48 M 752 458 H 772 V 438" stroke="#3B82F6" strokeOpacity="0.65" />
        </g>

        {/* Isometric Floor Construction Grid */}
        <g stroke="#19294A" strokeWidth="0.85">
          {FLOOR_GRID_STEPS_X.map((gx) => {
            const ln = isoLine([gx, -176, 0], [gx, 176, 0]);
            return <line key={`wf-gx-${gx}`} {...ln} />;
          })}
          {FLOOR_GRID_STEPS_Y.map((gy) => {
            const ln = isoLine([-220, gy, 0], [220, gy, 0]);
            return <line key={`wf-gy-${gy}`} {...ln} />;
          })}
        </g>

        {/* Hidden Structural Edges (Dashed X-ray CAD Pass) */}
        <g stroke="#263D69" strokeWidth="0.85" strokeDasharray="3 3">
          {[...plinthF.hidden, ...terraceF.hidden, ...atriumF.hidden, ...mezzF.hidden, ...clereF.hidden, ...canopyF.hidden].map(
            (ln, idx) => (
              <line key={`wf-hid-${idx}`} {...ln} />
            ),
          )}
          {/* Internal atrium truss diagonals */}
          <line {...isoLine([-84, 56, 26], [84, 56, 94])} />
          <line {...isoLine([-84, 56, 94], [84, 56, 26])} />
          <line {...isoLine([84, -56, 26], [84, 56, 94])} />
          <line {...isoLine([84, -56, 94], [84, 56, 26])} />
        </g>

        {/* Plinth & Entrance Approach Steps */}
        <g stroke="#5F82BE" strokeWidth="1.05" fill="#0B1324" fillOpacity="0.35">
          <polygon points={plinthF.top} />
          <polygon points={plinthF.left} />
          <polygon points={plinthF.right} />
          <polygon points={step1F.top} />
          <polygon points={step1F.left} />
          <polygon points={step1F.right} />
          <polygon points={step2F.top} />
          <polygon points={step2F.left} />
          <polygon points={step2F.right} />
        </g>

        {/* Upper Terrace */}
        <g stroke="#6C91CF" strokeWidth="1.1" fill="#0B1324" fillOpacity="0.3">
          <polygon points={terraceF.top} />
          <polygon points={terraceF.left} />
          <polygon points={terraceF.right} />
        </g>

        {/* Back Columns */}
        <g stroke="#4A689C" strokeWidth="0.95" fill="#09101E" fillOpacity="0.45">
          {PAVILION.backColumns.map((col, idx) => {
            const f = getBoxFaces(col);
            return (
              <React.Fragment key={`wf-bcol-${idx}`}>
                <polygon points={f.left} />
                <polygon points={f.right} />
              </React.Fragment>
            );
          })}
        </g>

        {/* Glazed Atrium Core + Curtain Wall Mullions */}
        <g stroke="#7CA0DC" strokeWidth="1.1" fill="#0A1222" fillOpacity="0.38">
          <polygon points={atriumF.left} />
          <polygon points={atriumF.right} />
        </g>
        <g stroke="#39558A" strokeWidth="0.85">
          {[-42, 0, 42].map((mx) => (
            <line key={`wf-mul-x-${mx}`} {...isoLine([mx, 56, 26], [mx, 56, 94])} />
          ))}
          {[-28, 0, 28].map((my) => (
            <line key={`wf-mul-y-${my}`} {...isoLine([84, my, 26], [84, my, 94])} />
          ))}
          <line {...isoLine([-84, 56, 60], [84, 56, 60])} />
          <line {...isoLine([84, -56, 60], [84, 56, 60])} />
        </g>

        {/* Front Structural Columns */}
        <g stroke="#85AAE6" strokeWidth="1.1" fill="#0C1629" fillOpacity="0.5">
          {PAVILION.frontColumns.map((col, idx) => {
            const f = getBoxFaces(col);
            return (
              <React.Fragment key={`wf-fcol-${idx}`}>
                <polygon points={f.top} />
                <polygon points={f.left} />
                <polygon points={f.right} />
              </React.Fragment>
            );
          })}
        </g>

        {/* Cantilevered Mezzanine Deck */}
        <g stroke="#8FB4EE" strokeWidth="1.2" fill="#0B1324" fillOpacity="0.52">
          <polygon points={mezzF.top} />
          <polygon points={mezzF.left} />
          <polygon points={mezzF.right} />
        </g>
        <g stroke="#3E5C94" strokeWidth="0.8">
          <line {...isoLine([-138, 94, 102], [138, 94, 102])} />
          <line {...isoLine([138, 94, 102], [138, -94, 102])} />
        </g>

        {/* Rooftop Terrace Back Balustrade */}
        <g stroke="#4B6CA6" strokeWidth="0.95">
          <polygon
            points={isoPts([
              [58, -66, 121],
              [128, -66, 121],
              [128, -66, 110],
              [58, -66, 110],
            ])}
            fill="#0D182D"
            fillOpacity="0.35"
          />
        </g>

        {/* Upper Clerestory Gallery */}
        <g stroke="#92B6F0" strokeWidth="1.2" fill="#0B1426" fillOpacity="0.55">
          <polygon points={clereF.top} />
          <polygon points={clereF.left} />
          <polygon points={clereF.right} />
        </g>
        <g stroke="#4E70AB" strokeWidth="0.9">
          <polygon
            points={isoPts([
              [-92, 66, 138],
              [48, 66, 138],
              [48, 66, 122],
              [-92, 66, 122],
            ])}
          />
          <polygon
            points={isoPts([
              [58, 56, 138],
              [58, -56, 138],
              [58, -56, 122],
              [58, 56, 122],
            ])}
          />
          {[-48, -4, 34].map((cx) => (
            <line key={`wf-clmul-${cx}`} {...isoLine([cx, 66, 122], [cx, 66, 138])} />
          ))}
        </g>

        {/* Rooftop Terrace Front Balustrade */}
        <g stroke="#5D84C7" strokeWidth="1" fill="#10213D" fillOpacity="0.28">
          <polygon
            points={isoPts([
              [128, 66, 121],
              [128, -66, 121],
              [128, -66, 110],
              [128, 66, 110],
            ])}
          />
          <polygon
            points={isoPts([
              [58, 66, 121],
              [128, 66, 121],
              [128, 66, 110],
              [58, 66, 110],
            ])}
          />
        </g>

        {/* Crown Canopy & Louver Ribs */}
        <g stroke="#A6C5F7" strokeWidth="1.25" fill="#0C1629" fillOpacity="0.62">
          <polygon points={canopyF.top} />
          <polygon points={canopyF.left} />
          <polygon points={canopyF.right} />
        </g>
        <g stroke="#3A588E" strokeWidth="0.8">
          {[-84, -52, 24, 48].map((lx) => (
            <line key={`wf-louver-${lx}`} {...isoLine([lx, -78, 160], [lx, 78, 160])} />
          ))}
        </g>

        {/* Isometric Rooftop Oculus CAD Ring */}
        <g>
          <ellipse cx={ocX} cy={ocY} rx="34" ry="19.63" stroke="#3B82F6" strokeWidth="1.35" />
          <ellipse
            cx={ocX}
            cy={ocY}
            rx="22"
            ry="12.7"
            stroke="#60A5FA"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          <ellipse cx={ocX} cy={ocY} rx="7.5" ry="4.33" stroke="#93C5FD" strokeWidth="1.1" />
          <line x1={ocX - 42} y1={ocY} x2={ocX + 42} y2={ocY} stroke="#3B82F6" strokeOpacity="0.45" strokeDasharray="3 3" />
          <line x1={ocX} y1={ocY - 26} x2={ocX} y2={ocY + 26} stroke="#3B82F6" strokeOpacity="0.45" strokeDasharray="3 3" />
        </g>

        {/* Technical Datum & Elevation Callout Lines */}
        <g stroke="#3B82F6" strokeOpacity="0.6" strokeWidth="0.9">
          <line x1={el0X} y1={el0Y} x2="118" y2={el0Y} strokeDasharray="3 3" />
          <line x1={el1X} y1={el1Y} x2="118" y2={el1Y} strokeDasharray="3 3" />
          <line x1={el2X} y1={el2Y} x2="118" y2={el2Y} strokeDasharray="3 3" />
          <line x1="126" y1={el2Y - 12} x2="126" y2={el0Y + 12} strokeOpacity="0.75" />
          {/* 45-degree architectural elevation ticks */}
          <line x1="122" y1={el0Y + 4} x2="130" y2={el0Y - 4} />
          <line x1="122" y1={el1Y + 4} x2="130" y2={el1Y - 4} />
          <line x1="122" y1={el2Y + 4} x2="130" y2={el2Y - 4} />

          {/* Isometric Cantilever Span Dimension */}
          <line x1={spanAnchorA[0]} y1={spanAnchorA[1]} x2={spanStart[0]} y2={spanStart[1]} strokeOpacity="0.45" />
          <line x1={spanAnchorB[0]} y1={spanAnchorB[1]} x2={spanEnd[0]} y2={spanEnd[1]} strokeOpacity="0.45" />
          <line x1={spanStart[0]} y1={spanStart[1]} x2={spanEnd[0]} y2={spanEnd[1]} strokeOpacity="0.8" />
          <circle cx={spanStart[0]} cy={spanStart[1]} r="2" fill="#3B82F6" />
          <circle cx={spanEnd[0]} cy={spanEnd[1]} r="2" fill="#3B82F6" />

          {/* Oculus Leader Callout */}
          <polyline points={`${ocX + 26},${ocY - 12} 592,92 724,92`} strokeOpacity="0.8" />
          <circle cx={ocX + 26} cy={ocY - 12} r="2.2" fill="#60A5FA" />
        </g>

        {/* Key Vertex Registration Markers */}
        <g fill="#93C5FD">
          <circle cx={el0X} cy={el0Y} r="2" />
          <circle cx={el1X} cy={el1Y} r="2" />
          <circle cx={el2X} cy={el2Y} r="2" />
        </g>

        {/* Blueprint Typography & Dimension Stamps */}
        <g fill="#7EA2DF" fontFamily="monospace" fontSize="10" letterSpacing="0.04em">
          <text x="114" y={el2Y + 3} textAnchor="end">EL +8.20m</text>
          <text x="114" y={el1Y + 3} textAnchor="end">EL +4.80m</text>
          <text x="114" y={el0Y + 3} textAnchor="end">EL +0.00m</text>
          <text x={spanMidX + 8} y={spanMidY - 14} textAnchor="middle" fill="#60A5FA">
            SPAN 11.40m // CANTILEVER
          </text>
          <text x="724" y="85" textAnchor="end" fill="#93C5FD">OCULUS DIA 4.80m</text>
          <text x="724" y="106" textAnchor="end" fill="#506FA6">SECTION A-A // CROWN</text>
          <text x="756" y="42" textAnchor="end" fill="#6D8EC9">
            MESH: 2,840 EDGES // SCALE 1:100
          </text>
          <text x="44" y="446" fill="#6D8EC9">DWG // KNT-PAV-04  ISO-30 CAD BLUEPRINT</text>
        </g>
      </svg>
    </div>
  );
};

const DefaultShadedLayer: React.FC<{ accentColor: string }> = ({ accentColor }) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `cl-pb-bg-${uid}`;
  const coolKeyId = `cl-pb-cool-${uid}`;
  const warmBounceId = `cl-pb-warm-${uid}`;
  const floorFadeId = `cl-pb-refl-${uid}`;
  const topRoofId = `cl-pb-top-${uid}`;
  const leftCoolId = `cl-pb-left-${uid}`;
  const rightWarmId = `cl-pb-right-${uid}`;
  const glassLeftId = `cl-pb-glassl-${uid}`;
  const glassRightId = `cl-pb-glassr-${uid}`;
  const aoUnderId = `cl-pb-ao-${uid}`;
  const oculusGlowId = `cl-pb-oculus-${uid}`;

  const plinthF = getBoxFaces(PAVILION.plinth);
  const step1F = getBoxFaces(PAVILION.stepLower);
  const step2F = getBoxFaces(PAVILION.stepUpper);
  const terraceF = getBoxFaces(PAVILION.terrace);
  const atriumF = getBoxFaces(PAVILION.atrium);
  const mezzF = getBoxFaces(PAVILION.mezzanine);
  const clereF = getBoxFaces(PAVILION.clerestory);
  const canopyF = getBoxFaces(PAVILION.canopy);

  const [ocX, ocY] = isoPt(-22, 0, 160);
  const [shadowX, shadowY] = isoPt(10, 14, 0);

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#090B11] select-none">
      <svg
        viewBox="0 0 800 480"
        className="h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={bgGradId} cx="48%" cy="46%" r="68%">
            <stop offset="0%" stopColor="#1B2336" />
            <stop offset="56%" stopColor="#0E121D" />
            <stop offset="100%" stopColor="#07090E" />
          </radialGradient>
          <radialGradient id={coolKeyId} cx="28%" cy="22%" r="55%">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={warmBounceId} cx="78%" cy="54%" r="48%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.11" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={floorFadeId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#26324E" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#131929" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#090B11" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={topRoofId} x1="220" y1="90" x2="520" y2="260" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5D709E" />
            <stop offset="55%" stopColor="#3B496B" />
            <stop offset="100%" stopColor="#26314A" />
          </linearGradient>
          <linearGradient id={leftCoolId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#354364" />
            <stop offset="100%" stopColor="#1A2236" />
          </linearGradient>
          <linearGradient id={rightWarmId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#46455E" />
            <stop offset="55%" stopColor="#2D3248" />
            <stop offset="100%" stopColor="#1D2030" />
          </linearGradient>
          <linearGradient id={glassLeftId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#162238" />
            <stop offset="50%" stopColor="#243554" />
            <stop offset="100%" stopColor="#0D1422" />
          </linearGradient>
          <linearGradient id={glassRightId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2A2633" />
            <stop offset="50%" stopColor="#3E3238" />
            <stop offset="100%" stopColor="#141621" />
          </linearGradient>
          <linearGradient id={aoUnderId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#04060B" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#04060B" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={oculusGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F0F7FF" stopOpacity="0.95" />
            <stop offset="35%" stopColor={accentColor} stopOpacity="0.85" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Studio Cyclorama Background with Cool Key + Warm Rim Wash */}
        <rect width="800" height="480" fill={`url(#${bgGradId})`} />
        <rect width="800" height="480" fill={`url(#${coolKeyId})`} />
        <rect width="800" height="480" fill={`url(#${warmBounceId})`} />

        {/* Subtle Studio Ground Plane + Isometric Floor Grid */}
        <polygon
          points={isoPts([
            [-220, -176, 0],
            [220, -176, 0],
            [220, 176, 0],
            [-220, 176, 0],
          ])}
          fill="#0B0E17"
          fillOpacity="0.65"
        />
        <g stroke="#28344E" strokeOpacity="0.32" strokeWidth="0.85">
          {FLOOR_GRID_STEPS_X.map((gx) => (
            <line key={`pb-gx-${gx}`} {...isoLine([gx, -176, 0], [gx, 176, 0])} />
          ))}
          {FLOOR_GRID_STEPS_Y.map((gy) => (
            <line key={`pb-gy-${gy}`} {...isoLine([-220, gy, 0], [220, gy, 0])} />
          ))}
        </g>

        {/* Floor Grid Reflection of Pavilion Front Plinth & Columns */}
        <g>
          <polygon
            points={isoPts([
              [-144, 104, 0],
              [144, 104, 0],
              [144, 104, -30],
              [-144, 104, -30],
            ])}
            fill={`url(#${floorFadeId})`}
          />
          <polygon
            points={isoPts([
              [144, 104, 0],
              [144, -104, 0],
              [144, -104, -30],
              [144, 104, -30],
            ])}
            fill={`url(#${floorFadeId})`}
            opacity="0.72"
          />
          {/* Subtle reflected warm atrium & accent glow on the glossy floor */}
          <ellipse cx="400" cy="378" rx="115" ry="18" fill="#F59E0B" fillOpacity="0.06" />
          <ellipse cx="430" cy="382" rx="75" ry="12" fill={accentColor} fillOpacity="0.08" />
        </g>

        {/* Soft Multi-Layer Ambient Occlusion & Directional Studio Shadow */}
        <ellipse cx={shadowX} cy={shadowY + 2} rx="188" ry="86" fill="#030408" opacity="0.58" />
        <polygon
          points={isoPts([
            [-148, -106, 0],
            [168, -102, 0],
            [176, 126, 0],
            [-132, 122, 0],
          ])}
          fill="#04050A"
          opacity="0.65"
        />

        {/* Lower Plinth + Stepped Approach */}
        <g>
          <polygon points={plinthF.top} fill="#313D5C" stroke="#5B6E9C" strokeWidth="0.9" />
          <polygon points={plinthF.left} fill={`url(#${leftCoolId})`} stroke="#2B3652" strokeWidth="0.9" />
          <polygon points={plinthF.right} fill={`url(#${rightWarmId})`} stroke="#453E52" strokeWidth="0.9" />

          <polygon points={step1F.top} fill="#3B496D" stroke="#687EB3" strokeWidth="0.8" />
          <polygon points={step1F.left} fill="#232D47" />
          <polygon points={step1F.right} fill="#2D3347" />

          <polygon points={step2F.top} fill="#46567F" stroke="#7890C9" strokeWidth="0.8" />
          <polygon points={step2F.left} fill="#28334F" />
          <polygon points={step2F.right} fill="#353B52" />
        </g>

        {/* Upper Terrace Slab + Contact AO */}
        <g>
          <polygon points={terraceF.top} fill={`url(#${topRoofId})`} stroke="#6E84BA" strokeWidth="1" />
          <polygon points={terraceF.left} fill="#26314D" stroke="#3B4B73" strokeWidth="0.9" />
          <polygon points={terraceF.right} fill="#34384E" stroke="#5C535A" strokeWidth="0.9" />
          {/* Terrace shadow cast by Atrium + Overhang */}
          <polygon
            points={isoPts([
              [-96, -68, 26],
              [104, -68, 26],
              [104, 72, 26],
              [-96, 72, 26],
            ])}
            fill="#070A12"
            opacity="0.52"
          />
        </g>

        {/* Back Pier Columns */}
        <g>
          {PAVILION.backColumns.map((col, idx) => {
            const f = getBoxFaces(col);
            return (
              <React.Fragment key={`pb-bcol-${idx}`}>
                <polygon points={f.left} fill="#202A42" />
                <polygon points={f.right} fill="#2B324A" />
              </React.Fragment>
            );
          })}
        </g>

        {/* Glazed Atrium Volume with Warm Interior Core + Cool Specular Reflection */}
        <g>
          <polygon points={atriumF.left} fill={`url(#${glassLeftId})`} stroke="#405582" strokeWidth="1" />
          <polygon points={atriumF.right} fill={`url(#${glassRightId})`} stroke="#6B5A56" strokeWidth="1" />

          {/* Warm interior architectural light glow */}
          <polygon
            points={isoPts([
              [-74, 56, 32],
              [74, 56, 32],
              [74, 56, 80],
              [-74, 56, 80],
            ])}
            fill="#F59E0B"
            fillOpacity="0.16"
          />
          <polygon
            points={isoPts([
              [84, -46, 32],
              [84, 46, 32],
              [84, 46, 80],
              [84, -46, 80],
            ])}
            fill="#FB923C"
            fillOpacity="0.14"
          />

          {/* Diagonal Specular Glass Reflections */}
          <polygon
            points={isoPts([
              [-66, 56, 28],
              [-32, 56, 28],
              [8, 56, 92],
              [-26, 56, 92],
            ])}
            fill="#DCEBFF"
            fillOpacity="0.12"
          />
          <polygon
            points={isoPts([
              [12, 56, 28],
              [28, 56, 28],
              [64, 56, 92],
              [48, 56, 92],
            ])}
            fill="#DCEBFF"
            fillOpacity="0.07"
          />

          {/* Dark Anodized Structural Mullions */}
          <g stroke="#293652" strokeWidth="1.5">
            {[-42, 0, 42].map((mx) => (
              <line key={`pb-mul-x-${mx}`} {...isoLine([mx, 56, 26], [mx, 56, 94])} />
            ))}
            {[-28, 0, 28].map((my) => (
              <line key={`pb-mul-y-${my}`} {...isoLine([84, my, 26], [84, my, 94])} />
            ))}
            <line {...isoLine([-84, 56, 60], [84, 56, 60])} />
            <line {...isoLine([84, -56, 60], [84, 56, 60])} />
          </g>

          {/* Cantilever Overhang AO Shadow across Upper Atrium */}
          <polygon
            points={isoPts([
              [-84, 56, 94],
              [84, 56, 94],
              [84, 56, 72],
              [-84, 56, 72],
            ])}
            fill={`url(#${aoUnderId})`}
          />
          <polygon
            points={isoPts([
              [84, 56, 94],
              [84, -56, 94],
              [84, -56, 72],
              [84, 56, 72],
            ])}
            fill={`url(#${aoUnderId})`}
          />
        </g>

        {/* Front Pier Columns */}
        <g>
          {PAVILION.frontColumns.map((col, idx) => {
            const f = getBoxFaces(col);
            return (
              <React.Fragment key={`pb-fcol-${idx}`}>
                <polygon points={f.left} fill="#2A3654" stroke="#4D6294" strokeWidth="0.7" />
                <polygon points={f.right} fill="#3D4058" stroke="#6B6068" strokeWidth="0.7" />
              </React.Fragment>
            );
          })}
        </g>

        {/* Cantilevered Mezzanine Roof Deck */}
        <g>
          <polygon points={mezzF.top} fill={`url(#${topRoofId})`} stroke="#7E97D1" strokeWidth="1.15" />
          <polygon points={mezzF.left} fill={`url(#${leftCoolId})`} stroke="#455885" strokeWidth="1" />
          <polygon points={mezzF.right} fill={`url(#${rightWarmId})`} stroke="#7D6B68" strokeWidth="1" />
          {/* Cool Key Edge Specular Highlight (Left/Top Ridge) */}
          <line {...isoLine([-138, -94, 110], [-138, 94, 110])} stroke="#B6CFFF" strokeWidth="1.4" strokeOpacity="0.75" />
          <line {...isoLine([-138, 94, 110], [138, 94, 110])} stroke="#9BB9F2" strokeWidth="1.2" strokeOpacity="0.6" />
          {/* Warm Rim Specular Highlight (Right Fascia Edge) */}
          <line {...isoLine([138, 94, 110], [138, -94, 110])} stroke="#F3C389" strokeWidth="1.35" strokeOpacity="0.72" />
          <line {...isoLine([-138, 94, 102], [138, 94, 102])} stroke="#182033" strokeWidth="1" />
          <line {...isoLine([138, 94, 102], [138, -94, 102])} stroke="#2B2733" strokeWidth="1" />
          {/* Clerestory Cast Shadow onto Rooftop Terrace */}
          <polygon
            points={isoPts([
              [58, -66, 110],
              [96, -54, 110],
              [96, 76, 110],
              [58, 66, 110],
            ])}
            fill="#0A0D16"
            opacity="0.48"
          />
        </g>

        {/* Rooftop Terrace Back Glass Balustrade */}
        <polygon
          points={isoPts([
            [58, -66, 121],
            [128, -66, 121],
            [128, -66, 110],
            [58, -66, 110],
          ])}
          fill="#60A5FA"
          fillOpacity="0.14"
          stroke="#7DA8E8"
          strokeOpacity="0.55"
          strokeWidth="0.9"
        />

        {/* Upper Clerestory Gallery */}
        <g>
          <polygon points={clereF.top} fill="#3B4A6E" stroke="#758EC9" strokeWidth="1" />
          <polygon points={clereF.left} fill={`url(#${leftCoolId})`} stroke="#455987" strokeWidth="1" />
          <polygon points={clereF.right} fill={`url(#${rightWarmId})`} stroke="#756463" strokeWidth="1" />

          {/* Ribbon Windows with Warm Interior Core */}
          <polygon
            points={isoPts([
              [-92, 66, 138],
              [48, 66, 138],
              [48, 66, 122],
              [-92, 66, 122],
            ])}
            fill="#142036"
            stroke="#516BA3"
            strokeWidth="0.9"
          />
          <polygon
            points={isoPts([
              [-88, 66, 135],
              [44, 66, 135],
              [44, 66, 124],
              [-88, 66, 124],
            ])}
            fill="#F59E0B"
            fillOpacity="0.22"
          />
          <polygon
            points={isoPts([
              [58, 56, 138],
              [58, -56, 138],
              [58, -56, 122],
              [58, 56, 122],
            ])}
            fill="#2E262E"
            stroke="#856F6A"
            strokeWidth="0.9"
          />
          <polygon
            points={isoPts([
              [58, 50, 135],
              [58, -50, 135],
              [58, -50, 124],
              [58, 50, 124],
            ])}
            fill="#FBBF24"
            fillOpacity="0.26"
          />

          {/* Overhang AO beneath Crown Canopy */}
          <polygon
            points={isoPts([
              [-102, 66, 148],
              [58, 66, 148],
              [58, 66, 139],
              [-102, 66, 139],
            ])}
            fill={`url(#${aoUnderId})`}
          />
          <polygon
            points={isoPts([
              [58, 66, 148],
              [58, -66, 148],
              [58, -66, 139],
              [58, 66, 139],
            ])}
            fill={`url(#${aoUnderId})`}
          />
        </g>

        {/* Rooftop Terrace Front Glass Balustrade */}
        <g>
          <polygon
            points={isoPts([
              [128, 66, 121],
              [128, -66, 121],
              [128, -66, 110],
              [128, 66, 110],
            ])}
            fill="#93C5FD"
            fillOpacity="0.16"
            stroke="#E5B784"
            strokeOpacity="0.65"
            strokeWidth="0.95"
          />
          <polygon
            points={isoPts([
              [58, 66, 121],
              [128, 66, 121],
              [128, 66, 110],
              [58, 66, 110],
            ])}
            fill="#60A5FA"
            fillOpacity="0.14"
            stroke="#8FB7F0"
            strokeOpacity="0.6"
            strokeWidth="0.95"
          />
        </g>

        {/* Crown Canopy & Warm/Cool Specular Bevel */}
        <g>
          <polygon points={canopyF.top} fill={`url(#${topRoofId})`} stroke="#91AAE3" strokeWidth="1.2" />
          <polygon points={canopyF.left} fill={`url(#${leftCoolId})`} stroke="#4C6294" strokeWidth="1" />
          <polygon points={canopyF.right} fill={`url(#${rightWarmId})`} stroke="#8B746C" strokeWidth="1" />
          {/* Cool key crest + Warm rim edge */}
          <line {...isoLine([-116, -78, 160], [-116, 78, 160])} stroke="#CCE0FF" strokeWidth="1.45" strokeOpacity="0.82" />
          <line {...isoLine([-116, 78, 160], [72, 78, 160])} stroke="#A6C4FA" strokeWidth="1.25" strokeOpacity="0.7" />
          <line {...isoLine([72, 78, 160], [72, -78, 160])} stroke="#F5C78E" strokeWidth="1.4" strokeOpacity="0.78" />
        </g>

        {/* Luminous Rooftop Oculus Skylight Beacon */}
        <g>
          <ellipse cx={ocX} cy={ocY} rx="46" ry="26.5" fill={accentColor} fillOpacity="0.18" />
          <ellipse
            cx={ocX}
            cy={ocY}
            rx="34"
            ry="19.63"
            fill="#0B101D"
            stroke="#8CA7DF"
            strokeWidth="1.5"
          />
          <ellipse
            cx={ocX}
            cy={ocY}
            rx="24"
            ry="13.86"
            fill={accentColor}
            fillOpacity="0.24"
            stroke={accentColor}
            strokeWidth="1.8"
          />
          <ellipse cx={ocX} cy={ocY} rx="14" ry="8.08" fill={`url(#${oculusGlowId})`} />
        </g>

        {/* Studio Render Metadata Stamps */}
        <g fill="#A8B4CE" fontFamily="monospace" fontSize="10" letterSpacing="0.04em">
          <text x="756" y="42" textAnchor="end">
            PBR STUDIO // COOL KEY + WARM RIM
          </text>
          <text x="44" y="446">SURFACE: ANODIZED SLATE // FLOOR AO + REFLECTION</text>
        </g>
      </svg>
    </div>
  );
};

export const ComparisonLens: React.FC<ComparisonLensProps> = ({
  beforeSrc,
  afterSrc,
  beforeContent,
  afterContent,
  beforeLabel = 'Wireframe',
  afterLabel = 'Rendered',
  initialPosition = 50,
  orientation = 'horizontal',
  followHover = false,
  accentColor = '#3B82F6',
  aspectRatio = '16 / 9',
  className = '',
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const clampedInitial = Math.max(0, Math.min(100, initialPosition));
  const targetRef = useRef<number>(clampedInitial);
  const currentRef = useRef<number>(clampedInitial);
  const [position, setPosition] = useState<number>(clampedInitial);
  const [dragging, setDragging] = useState<boolean>(false);

  // Sync if caller updates initialPosition
  useEffect(() => {
    const clamped = Math.max(0, Math.min(100, initialPosition));
    targetRef.current = clamped;
    currentRef.current = clamped;
    setPosition(clamped);
  }, [initialPosition]);

  // Smooth spring interpolation loop
  useEffect(() => {
    let rafId = 0;
    const step = () => {
      const diff = targetRef.current - currentRef.current;
      if (Math.abs(diff) > 0.04) {
        currentRef.current += diff * 0.26;
        setPosition(currentRef.current);
      } else if (currentRef.current !== targetRef.current) {
        currentRef.current = targetRef.current;
        setPosition(currentRef.current);
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updateFromClientPos = useCallback(
    (clientX: number, clientY: number) => {
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const raw =
        orientation === 'horizontal'
          ? ((clientX - rect.left) / rect.width) * 100
          : ((clientY - rect.top) / rect.height) * 100;
      targetRef.current = Math.max(0, Math.min(100, raw));
    },
    [orientation],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging || followHover) {
      updateFromClientPos(e.clientX, e.clientY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      setDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 3;
    if (
      (orientation === 'horizontal' && e.key === 'ArrowLeft') ||
      (orientation === 'vertical' && e.key === 'ArrowUp')
    ) {
      e.preventDefault();
      targetRef.current = Math.max(0, targetRef.current - step);
    } else if (
      (orientation === 'horizontal' && e.key === 'ArrowRight') ||
      (orientation === 'vertical' && e.key === 'ArrowDown')
    ) {
      e.preventDefault();
      targetRef.current = Math.min(100, targetRef.current + step);
    } else if (e.key === 'Home') {
      e.preventDefault();
      targetRef.current = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      targetRef.current = 100;
    }
  };

  const clipPath =
    orientation === 'horizontal'
      ? `inset(0 ${(100 - position).toFixed(2)}% 0 0)`
      : `inset(0 0 ${(100 - position).toFixed(2)}% 0)`;

  const renderedAfter = afterSrc ? (
    <img src={afterSrc} alt={afterLabel} className="h-full w-full object-cover select-none" draggable={false} />
  ) : (
    afterContent ?? <DefaultShadedLayer accentColor={accentColor} />
  );

  const renderedBefore = beforeSrc ? (
    <img src={beforeSrc} alt={beforeLabel} className="h-full w-full object-cover select-none" draggable={false} />
  ) : (
    beforeContent ?? <DefaultWireframeLayer />
  );

  return (
    <div
      ref={rootRef}
      role="slider"
      tabIndex={0}
      aria-label={`Compare ${beforeLabel} and ${afterLabel}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(position)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={`relative w-full overflow-hidden rounded-lg border border-[#1E2230] bg-[#0A0B0E] outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] select-none touch-none ${
        orientation === 'horizontal' ? 'cursor-ew-resize' : 'cursor-ns-resize'
      } ${className}`}
      style={{ aspectRatio }}
    >
      {/* After layer (base) */}
      <div className="absolute inset-0 h-full w-full">{renderedAfter}</div>

      {/* Before layer (clipped overlay) */}
      <div className="absolute inset-0 h-full w-full" style={{ clipPath }}>
        {renderedBefore}
      </div>

      {/* Labels */}
      {beforeLabel && (
        <span className="pointer-events-none absolute top-3 left-3 rounded border border-[#2A2F40] bg-[#0F1117]/90 px-2 py-0.5 text-[11px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          {beforeLabel}
        </span>
      )}
      {afterLabel && (
        <span className="pointer-events-none absolute right-3 bottom-3 rounded border border-[#2A2F40] bg-[#0F1117]/90 px-2 py-0.5 text-[11px] font-medium text-[#ECEEF2] backdrop-blur-sm">
          {afterLabel}
        </span>
      )}

      {/* Divider line and handle */}
      {orientation === 'horizontal' ? (
        <div
          className="pointer-events-none absolute inset-y-0 w-px"
          style={{
            left: `${position}%`,
            backgroundColor: accentColor,
            boxShadow: `0 0 0 1px rgba(10, 11, 14, 0.45)`,
          }}
        >
          <div
            className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-[#0F1117] text-[#ECEEF2] shadow-md transition-transform"
            style={{
              borderColor: dragging ? accentColor : '#2A2F40',
              transform: `translate(-50%, -50%) scale(${dragging ? 1.08 : 1})`,
            }}
          >
            <MoveHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
          </div>
        </div>
      ) : (
        <div
          className="pointer-events-none absolute inset-x-0 h-px"
          style={{
            top: `${position}%`,
            backgroundColor: accentColor,
            boxShadow: `0 0 0 1px rgba(10, 11, 14, 0.45)`,
          }}
        >
          <div
            className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-[#0F1117] text-[#ECEEF2] shadow-md transition-transform"
            style={{
              borderColor: dragging ? accentColor : '#2A2F40',
              transform: `translate(-50%, -50%) scale(${dragging ? 1.08 : 1})`,
            }}
          >
            <MoveVertical className="h-3.5 w-3.5" strokeWidth={1.75} />
          </div>
        </div>
      )}
    </div>
  );
};
