# Kinetika UI

An interactive React 19, TypeScript, and Tailwind CSS v4 component studio featuring **228 clean-room animated primitives across 22 categories** spanning WebGL2 shaders, Canvas 2D simulations, spring physics, analog instruments, micro-games, creative tools, visual node graphs, and telemetry HUDs.

## Studio Highlights

- **228 Interactive Components / 22 Categories** organized across Core & Visual, App & Systems, and Interactive Labs.
- **2-Pane Gallery Browser** with a grouped desktop category rail, live render engine filter (`WebGL`, `Canvas`, `Physics`, `CSS 3D`, `SVG`), grid density toggle (`3-col` / `4-col`), quick TSX copy, and persistent `localStorage` bookmarks.
- **Command Quick-Jump (`Ctrl+K` / `Cmd+K`)** with fuzzy scoring across names, categories, tags, and engines plus quick studio commands.
- **Live Stage Workspace** with collapsible category accordions, Focus/Zen fullscreen mode (`F`), 4 canvas backgrounds (`Dots`, `Grid`, `Dark`, `Check`), `Stage` / `Landing` / `Card` / `Mobile` viewport frames, and URL hash deep linking (`#studio/<id>`).
- **Syntax-Highlighted Source & Inspector** with live JSX usage snippet generation, `.tsx` download, progress-filled range sliders, modified prop indicators, and curated presets per component.
- **Zero External Runtime Media** — every shader, particle system, vector instrument, and Web Audio synth runs offline with `dt` clamping, `ResizeObserver`, `prefers-reduced-motion`, and user-gesture audio gating.

## Category Catalog (22 Categories / 228 Components)

| Group | Category ID | Label | Count |
| --- | --- | --- | ---: |
| Core & Visual | `text` | Text | 15 |
| Core & Visual | `backgrounds` | Backgrounds | 22 |
| Core & Visual | `images` | Images & Galleries | 15 |
| Core & Visual | `interface` | Interface | 21 |
| Core & Visual | `tactile` | 3D & Tactile | 16 |
| Core & Visual | `cursors` | Cursors | 11 |
| App & Systems | `ai` | AI & Agent UI | 8 |
| App & Systems | `controls` | Controls & Forms | 8 |
| App & Systems | `blocks` | Marketing & Sections | 8 |
| App & Systems | `dataviz` | Data & Navigation | 8 |
| App & Systems | `devtools` | DevTools & Code | 8 |
| App & Systems | `commerce` | Commerce & Fintech | 8 |
| App & Systems | `collab` | Collaboration | 8 |
| App & Systems | `layouts` | Loaders & Motion | 8 |
| Interactive Labs | `audio` | Audio & Media | 8 |
| Interactive Labs | `spatial` | Spatial & Canvas Labs | 8 |
| Interactive Labs | `optics` | Optics & Shaders | 8 |
| Interactive Labs | `mechanical` | Analog & Horology | 8 |
| Interactive Labs | `arcade` | Micro-Games & Toys | 8 |
| Interactive Labs | `creative` | Creative & Design Tools | 8 |
| Interactive Labs | `nodes` | Nodes & Visual Flows | 8 |
| Interactive Labs | `telemetry` | Sci-Fi HUD & Telemetry | 8 |
| **Total** | **22 Categories** | **All Primitives** | **228** |

## Getting Started

```bash
npm install
npm run dev
```

Build for production (strict TypeScript + Vite bundle):

```bash
npm run build
```

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` / `Cmd+K` | Open Quick-Jump Command Palette |
| `/` | Focus Catalog or Sidebar search input |
| `F` | Toggle Studio Focus / Zen Mode |
| `R` | Replay active component animation |
| `[` / `]` | Previous / Next component in Studio |
| `Esc` | Close Quick-Jump modal or exit Focus Mode |

## Tech Stack

- **React 19** (`useRef` strict typing, StrictMode-pure state updates)
- **TypeScript 5.7** (`tsc --noEmit` strict mode)
- **Vite 6** + **Tailwind CSS v4**
- **Lucide React** (1.5px stroke SVG iconography)

## License

[MIT](./LICENSE) — Copyright (c) 2026 FatihG60
