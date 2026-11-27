<div align="center">
  <img src="./docs/banner.svg" alt="Kinetika UI Banner" width="100%" />

  <br />
  <br />

  <p>
    <strong>Interactive React 19 + TypeScript component studio with 252 clean-room animated primitives and 8 ready-made full-page templates across 22 categories and 5 rendering engines.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19.0-161922?style=flat-square&logo=react&logoColor=60A5FA&labelColor=0F1117" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-161922?style=flat-square&logo=typescript&logoColor=3B82F6&labelColor=0F1117" alt="TypeScript 5.7" />
    <img src="https://img.shields.io/badge/Vite-6.2-161922?style=flat-square&logo=vite&logoColor=60A5FA&labelColor=0F1117" alt="Vite 6" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-161922?style=flat-square&logo=tailwindcss&logoColor=38BDF8&labelColor=0F1117" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Components-252-3B82F6?style=flat-square&labelColor=0F1117" alt="252 Components" />
    <img src="https://img.shields.io/badge/Templates-8-3B82F6?style=flat-square&labelColor=0F1117" alt="8 Page Templates" />
    <img src="https://img.shields.io/badge/Categories-22-161922?style=flat-square&labelColor=0F1117" alt="22 Categories" />
    <img src="https://img.shields.io/badge/License-MIT-161922?style=flat-square&labelColor=0F1117" alt="MIT License" />
  </p>

  <p>
    <a href="#showcase">Showcase</a>
    &nbsp;&middot;&nbsp;
    <a href="#studio-features">Studio Features</a>
    &nbsp;&middot;&nbsp;
    <a href="#ready-made-page-templates">Page Templates (8)</a>
    &nbsp;&middot;&nbsp;
    <a href="#component-catalog">Component Catalog (252)</a>
    &nbsp;&middot;&nbsp;
    <a href="#quick-start">Quick Start</a>
    &nbsp;&middot;&nbsp;
    <a href="#architecture">Architecture</a>
    &nbsp;&middot;&nbsp;
    <a href="#keyboard-shortcuts">Shortcuts</a>
  </p>
</div>

---

## Overview

**Kinetika UI** is a self-contained React 19 + TypeScript component library and interactive playground. Rather than bundling heavyweight external runtimes or remote media assets, every shader, physics simulation, mechanical instrument, micro-game, visual graph, and HUD component is engineered from scratch in strict TypeScript with live studio controls, preset configurations, copy-paste TSX source inspection, and responsive dark telemetry aesthetics.

---

## Showcase

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="./docs/screenshots/gallery-overview.png">
        <img src="./docs/screenshots/gallery-overview.png" alt="Kinetika UI 2-Pane Gallery Browser" width="100%" />
      </a>
      <p align="center"><strong>2-Pane Catalog Gallery</strong> &mdash; Grouped domain rail, live render engine filters, Spotlight picks, and 3/4-column grid density toggle.</p>
    </td>
    <td width="50%" valign="top">
      <a href="./docs/screenshots/studio-raymarch-sdf.png">
        <img src="./docs/screenshots/studio-raymarch-sdf.png" alt="RaymarchSdfSculptor WebGL Studio" width="100%" />
      </a>
      <p align="center"><strong>WebGL2 SDF Raymarcher</strong> &mdash; Real-time smooth-min GLSL sculpture with collapsible accordion sidebar and cobalt-filled sliders.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="./docs/screenshots/studio-prism-dispersion.png">
        <img src="./docs/screenshots/studio-prism-dispersion.png" alt="PrismDispersionLab Canvas 2D Optics" width="100%" />
      </a>
      <p align="center"><strong>Snell Optical Raytracer</strong> &mdash; Interactive 400&ndash;700nm Cauchy spectral dispersion, internal reflection tracking, and surface normals.</p>
    </td>
    <td width="50%" valign="top">
      <a href="./docs/screenshots/studio-step-sequencer.png">
        <img src="./docs/screenshots/studio-step-sequencer.png" alt="StepSequencer Drum & Synth Matrix" width="100%" />
      </a>
      <p align="center"><strong>Audio &amp; Rhythm Studio</strong> &mdash; 4x16 pattern sequencer with BPM/swing sliders and gesture-gated Web Audio drum synthesis.</p>
    </td>
  </tr>
</table>

---

## Studio Features

- **2-Pane Catalog Explorer:** Dedicated desktop category rail grouped into **Core & Visual**, **App & Systems**, and **Interactive Labs**, paired with a slim single-row sticky toolbar, editorial Spotlight picks, `Surprise Me` launcher, and `3-col` / `4-col` card density switch.
- **Quick-Jump Command Palette (`Ctrl+K` / `Cmd+K`):** Instant fuzzy scoring across all `252` component names, categories, tags, and render engines alongside studio actions (`Open Catalog Gallery`, `Surprise Me`, `Focus Mode`).
- **Live Workspace Stage:** Switch seamlessly between **Preview**, **Source** (zero-dependency TSX syntax highlighting + `.tsx` download + live usage snippet), and **Props** documentation tabs.
- **Viewport & Canvas Surfaces:** Test any component across `Stage`, `Landing` hero frame, `Card`, and `Mobile` (`390px`) containers over `Dots`, `Grid` blueprint, `Dark`, or `Check` stage backgrounds, or press `F` for distraction-free **Focus Mode**.
- **Interactive Prop Inspector:** Real-time range sliders with cobalt progress fill (`--range-pct`), color pickers, switches, selects, curated presets per component, modified indicator dots, and `Reset (N)` change tracking.
- **Bookmarks & Deep Linking:** Persistent `localStorage` component favorites across Gallery, Sidebar, Quick-Jump, and Stage plus URL hash state (`#gallery/<category>`, `#studio/<component-id>`, and `#templates/<template-id>`).
- **Ready-Made Page Templates (`Templates 8`):** Dedicated full-page template studio with category filtering, `Live Page Preview` vs. syntax-highlighted `Template TSX` source inspection, `Full` / `Tablet` / `Mobile` width frames, `.tsx` download/copy, and clickable `Composed Primitives` chips linking back to any underlying component in Studio.

---

## Component Catalog

All **252 components** across **22 categories** include at least **3 curated presets**, live inspector controls, TypeScript prop documentation, and raw TSX source code (`?raw`).

| Domain Group | Category ID | Label | Count | Highlight Primitives |
| --- | --- | --- | ---: | --- |
| **Core & Visual** | `text` | Text | 15 | `KineticDecodeText`, `AsciiRippleText`, `SplitFlipText`, `ParticleText` |
| **Core & Visual** | `backgrounds` | Backgrounds | 22 | `AuroraVeil`, `CausticWater`, `WarpTunnel`, `TopographicLines` |
| **Core & Visual** | `images` | Images & Galleries | 15 | `ComparisonLens`, `ShaderRevealCard`, `ZoomLoupe`, `AccordionGallery` |
| **Core & Visual** | `interface` | Interface | 21 | `TerminalReplay`, `CodeMorph`, `CreditCard3D`, `PipelineFlow` |
| **Core & Visual** | `tactile` | 3D & Tactile | 16 | `BlackHole`, `LiquidOrb`, `TactileKeycaps`, `ReceiptPrinter` |
| **Core & Visual** | `cursors` | Cursors | 11 | `KineticCursor`, `PixelMagnetCursor`, `DraftingCursor`, `DitherCursor` |
| **App & Systems** | `ai` | AI & Agent UI | 32 | `AgentSwarmBoard`, `LlmArenaBattle`, `RagRetrievalInspector`, `ModelRouterFlow` |
| **App & Systems** | `controls` | Controls & Forms | 8 | `CommandPalette`, `RadialMenu`, `SpringTabs`, `DateRangeStrip` |
| **App & Systems** | `blocks` | Marketing & Sections | 8 | `BentoFeatureGrid`, `PricingMatrix`, `ChangelogTimeline`, `ComparisonTable` |
| **App & Systems** | `dataviz` | Data & Navigation | 8 | `HeatmapCalendar`, `RadialGaugeCluster`, `KanbanMiniBoard`, `SparklineTable` |
| **App & Systems** | `devtools` | DevTools & Code | 8 | `DiffViewer`, `JsonTreeInspector`, `ApiRequestPlayground`, `RegexTesterLab` |
| **App & Systems** | `commerce` | Commerce & Fintech | 8 | `OrderBookDepth`, `CheckoutCardForm`, `CryptoTickerTape`, `InvoiceLedgerCard` |
| **App & Systems** | `collab` | Collaboration | 8 | `LiveCursorPresence`, `CommentPinBoard`, `PermissionMatrix`, `VersionHistoryRail` |
| **App & Systems** | `layouts` | Loaders & Motion | 8 | `MorphingModalDialog`, `SpotlightSearchOverlay`, `MagneticNavRail`, `KineticSpinnerSet` |
| **Interactive Labs** | `audio` | Audio & Media | 8 | `StepSequencer`, `SpectrumAnalyzer`, `SynthPadXY`, `EqualizerCurve` |
| **Interactive Labs** | `spatial` | Spatial & Canvas Labs | 8 | `BoidsFlockCanvas`, `VoronoiTessellation`, `GravityWellSim`, `IsometricVoxelPad` |
| **Interactive Labs** | `optics` | Optics & Shaders | 8 | `PrismDispersionLab`, `RaymarchSdfSculptor`, `ChromaticLensCard`, `ReactionDiffusionPad` |
| **Interactive Labs** | `mechanical` | Analog & Horology | 8 | `SplitFlapBoard`, `NixieTubeClock`, `PatchBayMatrix`, `AnalogVuConsole` |
| **Interactive Labs** | `arcade` | Micro-Games & Toys | 8 | `SandPhysicsSandbox`, `HexTilePathfinder`, `ElasticStringHarp`, `CircuitLogicSandbox` |
| **Interactive Labs** | `creative` | Creative & Design Tools | 8 | `CubicBezierEditor`, `MeshGradientStudio`, `PixelSpriteEditor`, `ColorHarmonyWheel` |
| **Interactive Labs** | `nodes` | Nodes & Visual Flows | 8 | `NodeGraphEditor`, `StateMachineCanvas`, `GitBranchVisualizer`, `DataFlowSankey` |
| **Interactive Labs** | `telemetry` | Sci-Fi HUD & Telemetry | 8 | `OrbitalGlobeTracker`, `RadarSweepScope`, `FlightAttitudeHud`, `SystemTopologyMap` |
| **Total** | **22 Categories** | **All Primitives** | **252** | **Zero external runtime media or API calls** |

<details>
<summary><strong>Browse Core & Visual Components (100 Components)</strong></summary>

- **Text (15):** `AsciiRippleText`, `BlurHighlight`, `GlitchText`, `KineticDecodeText`, `KineticMarquee`, `LetterSwap3D`, `ParticleText`, `RedactedReveal`, `SignalType`, `SplitFlipText`, `SpringLettering`, `TextCube`, `TextPath`, `TextScatter`, `WaveType`
- **Backgrounds (22):** `AsciiFlowField`, `AuroraVeil`, `CausticWater`, `ChromaGrid`, `CircuitFlash`, `ConstellationNet`, `DottedWaveField`, `FluidGradient`, `GlassCoins`, `GlassKeys`, `GlitterWarp`, `GrainMass`, `LightBeams`, `LightspeedField`, `MatrixRain`, `NeonRain`, `PerspectiveGrid`, `ShaderWaves`, `SpectralTiles`, `StippleGradient`, `TopographicLines`, `WarpTunnel`
- **Images & Galleries (15):** `AccordionGallery`, `CircleGallery`, `CircleStack`, `ComparisonLens`, `DraggableGrid`, `HoverPreviewList`, `InfiniteGallery`, `LiquidSwap`, `ParallaxCarousel`, `PixelReveal`, `PixelateHover`, `RotatingCards`, `ScrollStoryDeck`, `ShaderRevealCard`, `ZoomLoupe`
- **Interface (21):** `AnimatedList`, `ArcList`, `BrowserWindow`, `CardSpread`, `ChromaCard`, `ClickStack`, `CodeMorph`, `CommandDock`, `CreditCard3D`, `DepthTiltCard`, `DeviceMockup`, `FrameBorder`, `InstrumentDial`, `ParticleChart`, `PipelineFlow`, `SignalMap`, `SignaturePad`, `SimpleGraph`, `StoryPlayer`, `TerminalReplay`, `WaveformPlayer`
- **3D & Tactile (16):** `BlackHole`, `ChromeOrbit`, `ElasticSticker`, `FogSphere`, `LiquidOrb`, `MagneticSwitch`, `OrbitalSphere`, `PageFlip`, `PhotonKnot`, `PinScreen`, `PortalVortex`, `ReceiptPrinter`, `ScratchCard`, `SpinViewer`, `TactileKeycaps`, `TumbleWall`
- **Cursors (11):** `ArcCursor`, `AsciiCursor`, `DitherCursor`, `DraftingCursor`, `GlassCursor`, `GyroscopeCursor`, `KineticCursor`, `LabelOrbitCursor`, `PixelMagnetCursor`, `RibbonPulseCursor`, `TesseraTrail`

</details>

<details>
<summary><strong>Browse App & Systems Components (88 Components)</strong></summary>

- **AI & Agent UI (32):** `AgentDiffPatchCard`, `AgentLoopMonitor`, `AgentMemoryGraph`, `AgentPlanChecklist`, `AgentReasoningTrace`, `AgentSwarmBoard`, `AiSuggestionChips`, `ArtifactSplitPreview`, `ChatBranchNavigator`, `CitationSpotlight`, `ContextWindowMeter`, `EmbeddingClusterMap`, `EvalBenchmarkMatrix`, `FineTuneLossCurve`, `GuardrailShieldPanel`, `LlmArenaBattle`, `McpServerInspector`, `ModelCompareMatrix`, `ModelRouterFlow`, `MultimodalAttachmentBar`, `PromptComposer`, `PromptTemplateLibrary`, `RagRetrievalInspector`, `StreamingMarkdown`, `StructuredOutputSchema`, `TerminalAgentStream`, `TokenCostEstimator`, `TokenSpeedTelemetry`, `ToolApprovalCard`, `ToolCallTimeline`, `VoiceConversationDock`, `VoiceWaveformOrb`
- **Controls & Forms (8):** `CommandPalette`, `DateRangeStrip`, `MagneticButton`, `OtpCodeInput`, `RadialMenu`, `SegmentedSlider`, `SpringTabs`, `TagTokenInput`
- **Marketing & Sections (8):** `BentoFeatureGrid`, `ChangelogTimeline`, `ComparisonTable`, `FaqAccordion`, `HeroSplitShowcase`, `MetricTickerBand`, `PricingMatrix`, `TestimonialWall`
- **Data & Navigation (8):** `FileTreeExplorer`, `HeatmapCalendar`, `KanbanMiniBoard`, `RadialGaugeCluster`, `SparklineTable`, `SplitResizablePane`, `StepperFlow`, `ToastStack`
- **DevTools & Code (8):** `ApiRequestPlayground`, `CronScheduleBuilder`, `DiffViewer`, `EnvVaultEditor`, `JsonTreeInspector`, `LogStreamConsole`, `RegexTesterLab`, `ShortcutCheatSheet`
- **Commerce & Fintech (8):** `CartDrawerMini`, `CheckoutCardForm`, `CryptoTickerTape`, `CurrencyConverter`, `InvoiceLedgerCard`, `OrderBookDepth`, `ProductVariantPicker`, `SubscriptionUsageMeter`
- **Collaboration (8):** `ActivityFeedStream`, `CommentPinBoard`, `LiveCursorPresence`, `NotificationCenter`, `PermissionMatrix`, `PresenceAvatarStack`, `ReactionPickerBar`, `VersionHistoryRail`
- **Loaders & Motion (8):** `ContextMenuSurface`, `EmptyStateCanvas`, `KineticSpinnerSet`, `MagneticNavRail`, `MorphingModalDialog`, `ProgressRingStepper`, `SkeletonShimmerCard`, `SpotlightSearchOverlay`

</details>

<details>
<summary><strong>Browse Interactive Labs Components (64 Components)</strong></summary>

- **Audio & Media (8):** `AudioMixerRack`, `EqualizerCurve`, `OscilloscopeMonitor`, `SpectrumAnalyzer`, `StepSequencer`, `SynthPadXY`, `VideoTimelineScrubber`, `VinylTurntable`
- **Spatial & Canvas Labs (8):** `BoidsFlockCanvas`, `GameOfLifeGrid`, `GravityWellSim`, `IsometricVoxelPad`, `LSystemBotany`, `MagneticCompassField`, `PendulumWave`, `VoronoiTessellation`
- **Optics & Shaders (8):** `ChromaticLensCard`, `HolographicFoilBadge`, `KaleidoscopeMirror`, `LaserMirrorBench`, `MoireInterferenceStudio`, `PrismDispersionLab`, `RaymarchSdfSculptor`, `ReactionDiffusionPad`
- **Analog & Horology (8):** `AnalogVuConsole`, `ChronographWatch`, `FlipDotMatrix`, `MechanicalCounterWheel`, `NixieTubeClock`, `PatchBayMatrix`, `RotarySafeDial`, `SplitFlapBoard`
- **Micro-Games & Toys (8):** `CircuitLogicSandbox`, `ElasticStringHarp`, `HexTilePathfinder`, `LightsOutGrid`, `MagnetMarbleMaze`, `MiniSynthRhythmTap`, `SandPhysicsSandbox`, `TypingVelocityArena`
- **Creative & Design Tools (8):** `ColorHarmonyWheel`, `CubicBezierEditor`, `GridBlueprintBuilder`, `MeshGradientStudio`, `NoiseTextureForge`, `PixelSpriteEditor`, `SvgPathMorphStudio`, `TypographyScaleLab`
- **Nodes & Visual Flows (8):** `DataFlowSankey`, `DecisionTreeExplorer`, `DependencyOrbitGraph`, `GitBranchVisualizer`, `NodeGraphEditor`, `RadialMindMap`, `ShaderNodePipeline`, `StateMachineCanvas`
- **Sci-Fi HUD & Telemetry (8):** `BiometricPulseMonitor`, `FlightAttitudeHud`, `OrbitalGlobeTracker`, `RadarSweepScope`, `SatelliteLinkTelemetry`, `SeismographDrum`, `SystemTopologyMap`, `ThermalHeatmapMatrix`

</details>

---

## Quick Start

### Run the Interactive Studio Locally

```bash
git clone https://github.com/FatihG60/kinetika-ui.git
cd kinetika-ui
npm install
npm run dev
```

Open `http://localhost:5173` (or run `npm run build` for strict TypeScript checking + production bundle output in `dist/`).

### Copy-Paste Component Usage

Every primitive is also re-exported from [`src/components/kit/index.ts`](./src/components/kit/index.ts) or can be copied standalone from the Studio **Source** tab:

```tsx
import {
  PrismDispersionLab,
  RaymarchSdfSculptor,
  SplitFlapBoard,
} from './components/kit';

export function ShowcaseSection() {
  return (
    <div className="grid gap-6">
      <RaymarchSdfSculptor
        smoothness={0.45}
        speed={0.8}
        fresnelPower={2.6}
        primitiveScale={1.0}
        coreColor="#162244"
        accentColor="#3B82F6"
      />

      <PrismDispersionLab
        ior={1.84}
        dispersion={0.36}
        beamAngleDeg={-4}
        rayCount={17}
        showNormals
      />

      <SplitFlapBoard
        preset="telemetry"
        text="ORBIT 412 KM|VEL 7.66 KM/S"
        flipSpeedMs={90}
        staggerMs={28}
      />
    </div>
  );
}
```

---

## Ready-Made Page Templates

Switch to the **Templates** workspace in the top bar (or navigate directly to `#templates/<id>`) to inspect **8 production-structured full-page compositions** built strictly from Kinetika UI's 252 clean-room primitives. Each template runs interactively in live mode, supports `Full` / `Tablet` / `Mobile` responsive preview widths, exposes one-click TSX source export, and links every composed primitive directly into Studio.

<p align="center">
  <a href="./docs/screenshots/templates-ai-ide.png">
    <img src="./docs/screenshots/templates-ai-ide.png" alt="Kinetika UI Templates Workspace — AI Agent IDE & Swarm Control" width="100%" />
  </a>
</p>

| Template ID | Name | Domain | Primitives | Key Composed Primitives |
| --- | --- | --- | ---: | --- |
| `ai-agent-ide` | AI Agent IDE & Swarm Control | AI & Agents | 11 | `MagneticNavRail`, `AgentSwarmBoard`, `AgentPlanChecklist`, `AgentDiffPatchCard`, `ToolApprovalCard`, `TerminalAgentStream`, `ContextWindowMeter`, `TokenSpeedTelemetry`, `PromptComposer`, `McpServerInspector`, `AgentMemoryGraph` |
| `ai-eval-ops` | AI EvalOps & Safety Hub | AI & Agents | 8 | `LlmArenaBattle`, `EvalBenchmarkMatrix`, `ModelRouterFlow`, `GuardrailShieldPanel`, `TokenCostEstimator`, `RagRetrievalInspector`, `EmbeddingClusterMap`, `FineTuneLossCurve` |
| `saas-flagship-landing` | SaaS Flagship Developer Landing | SaaS Landing | 11 | `AuroraVeil`, `KineticDecodeText`, `MagneticButton`, `MetricTickerBand`, `HeroSplitShowcase`, `BentoFeatureGrid`, `ComparisonTable`, `PricingMatrix`, `TestimonialWall`, `ChangelogTimeline`, `FaqAccordion` |
| `fintech-trading-desk` | Fintech Exchange & Billing Desk | Fintech | 8 | `CryptoTickerTape`, `OrderBookDepth`, `CurrencyConverter`, `SparklineTable`, `CheckoutCardForm`, `InvoiceLedgerCard`, `SubscriptionUsageMeter`, `CartDrawerMini` |
| `devtools-observability` | Cloud DevTools & Observability | DevTools | 9 | `FileTreeExplorer`, `ApiRequestPlayground`, `LogStreamConsole`, `DiffViewer`, `JsonTreeInspector`, `CronScheduleBuilder`, `EnvVaultEditor`, `RegexTesterLab`, `ShortcutCheatSheet` |
| `audio-production-daw` | Audio Production DAW Rack | Audio DAW | 9 | `StepSequencer`, `AudioMixerRack`, `SpectrumAnalyzer`, `AnalogVuConsole`, `SynthPadXY`, `PatchBayMatrix`, `OscilloscopeMonitor`, `EqualizerCurve`, `VideoTimelineScrubber` |
| `mission-control-hud` | Mission Control & Telemetry HUD | Mission HUD | 8 | `SplitFlapBoard`, `OrbitalGlobeTracker`, `RadarSweepScope`, `FlightAttitudeHud`, `SatelliteLinkTelemetry`, `SeismographDrum`, `ThermalHeatmapMatrix`, `SystemTopologyMap` |
| `collab-design-studio` | Collaborative Design Studio | Design Lab | 12 | `PresenceAvatarStack`, `ReactionPickerBar`, `NotificationCenter`, `LiveCursorPresence`, `CommentPinBoard`, `VersionHistoryRail`, `ActivityFeedStream`, `CubicBezierEditor`, `ColorHarmonyWheel`, `TypographyScaleLab`, `MeshGradientStudio`, `NodeGraphEditor` |

---

## Architecture

### Rendering & Chunking Pipeline

`vite.config.ts` isolates `?raw` source imports from executable modules, extracts the shared `setupShaderCanvas` WebGL utility (`kit-webgl`), and splits kit waves into balanced asynchronous chunks for zero circular warnings.

```mermaid
flowchart LR
  Studio["Studio Shell (TopBar, GalleryOverview, TemplatesWorkspace, StageWorkspace)"] --> Catalog["src/registry/catalog.tsx (22 Categories / 252 Entries)"]
  Studio --> TplCatalog["src/registry/templatesCatalog.tsx (8 Ready-Made Templates)"]
  Catalog -->|"?raw source strings"| WaveCats["catalogWave2 .. catalogWave8*"]
  TplCatalog -->|"?raw source strings"| TplFiles["src/components/templates/*.tsx"]
  Studio --> Barrel["src/components/kit/index.ts"]
  TplFiles --> Barrel
  Barrel --> WebGLUtil["kit-webgl (shaderUtils.ts)"]
  Barrel --> CoreKit["kit-components (text, backgrounds, images, interface, tactile, cursors)"]
  Barrel --> AiKit["kit-ai (32 AI & Agent UI primitives)"]
  Barrel --> AppKit["kit-app-ui & kit-wave6 (Controls, Blocks, DataViz, DevTools, Commerce, Audio, Spatial, Collab, Layouts)"]
  Barrel --> LabKit["kit-wave7a & kit-wave7b (Optics, Mechanical, Arcade, Creative, Nodes, Telemetry)"]
  WebGLUtil --> LabKit
  WebGLUtil --> CoreKit
```

### Project Structure

```text
kinetika-ui/
├── docs/
│   ├── banner.svg                 # Vector hero banner
│   └── screenshots/               # Verified Gallery, Studio & Templates screenshots
├── src/
│   ├── components/
│   │   ├── kit/                   # 252 components grouped across 22 folders + webgl/shaderUtils.ts
│   │   ├── templates/             # 8 ready-made full-page React templates
│   │   └── studio/                # GalleryOverview, TemplatesWorkspace, Sidebar, StageWorkspace, InspectorPanel, TopBar, CommandQuickJump
│   ├── registry/                  # catalog.tsx + wave catalogs + templatesCatalog.tsx
│   ├── types/studio.ts            # CategoryId, EngineKind, ComponentEntry, TemplateCategory, TemplateEntry
│   ├── App.tsx                    # State persistence, URL hash routing (#gallery, #studio, #templates), keyboard shortcuts
│   └── index.css                  # Tailwind v4 tokens, studio surfaces, range slider fill track
├── vite.config.ts                 # Clean manualChunks isolation
├── package.json
└── LICENSE
```

---

## Engineering Guarantees

- **Strict TypeScript & React 19 Compliance:** Every TypeScript/TSX module in `src/` passes `tsc --noEmit` with initialized `useRef` generics and React StrictMode-pure state updaters.
- **Deterministic Frame Safety:** All `requestAnimationFrame` physics and shader loops clamp `dt` (`<= 0.05s`), guard finite numbers, observe container bounds with `ResizeObserver`, cap device pixel ratio (`Math.min(dpr, 2)`), pause when `document.hidden`, and honor `prefers-reduced-motion`.
- **Browser-Safe Web Audio:** Audio components (`SpectrumAnalyzer`, `StepSequencer`, `SynthPadXY`, `MiniSynthRhythmTap`, `ElasticStringHarp`) construct `AudioContext` strictly inside user gesture handlers, guard output via `DynamicsCompressorNode`, and close contexts on unmount.
- **Exact Control Step Alignment:** Every `range` control default and all 3 presets per component align mathematically (`min + k * step`) to prevent browser slider snapping drift.

---

## Keyboard Shortcuts

| Shortcut | Scope | Action |
| --- | --- | --- |
| `Ctrl+K` / `Cmd+K` | Global | Open Quick-Jump Command Palette |
| `/` | Global | Focus Catalog, Sidebar search, or Quick-Jump |
| `F` | Studio & Templates | Toggle distraction-free Focus Mode (hide sidebars) |
| `R` | Studio | Replay active component animation (`replayKey++`) |
| `[` / `]` | Studio & Templates | Step to previous / next component or page template |
| `Esc` | Global | Close Quick-Jump palette or exit Focus Mode |

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run build` | Run `tsc --noEmit` followed by production Vite build in `dist/` |
| `npm run preview` | Preview the production `dist/` bundle locally |

---

## Contributing

Contributions adding new clean-room primitives or visual studios are welcome:

1. Create your self-contained component under the appropriate `src/components/kit/<category>/` folder without external URLs or runtime assets.
2. Export both the component and its `Props` interface from `src/components/kit/index.ts`.
3. Register its `ComponentEntry` (defaults, 3 step-aligned presets, controls, `propDocs`, and `?raw` source import) in the corresponding `src/registry/catalog*.tsx` file.
4. Run `npm run build` to verify strict TypeScript checks and clean Vite chunk output before opening a pull request.

## License

[MIT](./LICENSE) &mdash; Copyright &copy; 2026 [FatihG60](https://github.com/FatihG60)
