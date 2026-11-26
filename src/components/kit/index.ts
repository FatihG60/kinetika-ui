// Text
export { KineticDecodeText } from './text/KineticDecodeText';
export type { KineticDecodeTextProps, KineticTextMode } from './text/KineticDecodeText';

export { KineticMarquee } from './text/KineticMarquee';
export type { KineticMarqueeProps } from './text/KineticMarquee';

export { GlitchText } from './text/GlitchText';
export type { GlitchTextProps } from './text/GlitchText';

export { ParticleText } from './text/ParticleText';
export type { ParticleTextProps } from './text/ParticleText';

export { TextPath } from './text/TextPath';
export type { TextPathProps, TextPathShape } from './text/TextPath';

export { TextCube } from './text/TextCube';
export type { TextCubeProps } from './text/TextCube';

export { BlurHighlight } from './text/BlurHighlight';
export type { BlurHighlightProps, BlurHighlightMode } from './text/BlurHighlight';

export { SpringLettering } from './text/SpringLettering';
export type { SpringLetteringProps } from './text/SpringLettering';

export { AsciiRippleText } from './text/AsciiRippleText';
export type { AsciiRippleTextProps } from './text/AsciiRippleText';

export { LetterSwap3D } from './text/LetterSwap3D';
export type { LetterSwap3DProps, LetterSwapDirection } from './text/LetterSwap3D';

export { TextScatter } from './text/TextScatter';
export type { TextScatterProps } from './text/TextScatter';

export { SignalType } from './text/SignalType';
export type { SignalTypeProps } from './text/SignalType';

export { SplitFlipText } from './text/SplitFlipText';
export type { SplitFlipTextProps } from './text/SplitFlipText';

export { WaveType } from './text/WaveType';
export type { WaveTypeProps } from './text/WaveType';

export { RedactedReveal } from './text/RedactedReveal';
export type { RedactedRevealProps, RedactedRevealMode } from './text/RedactedReveal';

// Backgrounds & Shaders
export {
  createQuadShaderProgram,
  setupShaderCanvas,
  hexToVec3,
  hexToRgbBytes,
  DEFAULT_QUAD_VERTEX_SHADER,
} from './webgl/shaderUtils';
export type {
  Vec2,
  Vec3,
  ShaderUniformValue,
  ShaderUniformMap,
  QuadShaderProgram,
  ShaderFrameContext,
  SetupShaderCanvasOptions,
  ShaderCanvasController,
} from './webgl/shaderUtils';

export { DottedWaveField } from './backgrounds/DottedWaveField';
export type { DottedWaveFieldProps } from './backgrounds/DottedWaveField';

export { AsciiFlowField } from './backgrounds/AsciiFlowField';
export type { AsciiFlowFieldProps } from './backgrounds/AsciiFlowField';

export { PerspectiveGrid } from './backgrounds/PerspectiveGrid';
export type { PerspectiveGridProps } from './backgrounds/PerspectiveGrid';

export { FluidGradient } from './backgrounds/FluidGradient';
export type { FluidGradientProps } from './backgrounds/FluidGradient';

export { ShaderWaves } from './backgrounds/ShaderWaves';
export type { ShaderWavesProps } from './backgrounds/ShaderWaves';

export { LightBeams } from './backgrounds/LightBeams';
export type { LightBeamsProps } from './backgrounds/LightBeams';

export { CircuitFlash } from './backgrounds/CircuitFlash';
export type { CircuitFlashProps } from './backgrounds/CircuitFlash';

export { StippleGradient } from './backgrounds/StippleGradient';
export type { StippleGradientProps } from './backgrounds/StippleGradient';

export { GrainMass } from './backgrounds/GrainMass';
export type { GrainMassProps } from './backgrounds/GrainMass';

export { SpectralTiles } from './backgrounds/SpectralTiles';
export type { SpectralTilesProps } from './backgrounds/SpectralTiles';

export { LightspeedField } from './backgrounds/LightspeedField';
export type { LightspeedFieldProps } from './backgrounds/LightspeedField';

export { GlassCoins } from './backgrounds/GlassCoins';
export type { GlassCoinsProps } from './backgrounds/GlassCoins';

export { AuroraVeil } from './backgrounds/AuroraVeil';
export type { AuroraVeilProps } from './backgrounds/AuroraVeil';

export { CausticWater } from './backgrounds/CausticWater';
export type { CausticWaterProps } from './backgrounds/CausticWater';

export { WarpTunnel } from './backgrounds/WarpTunnel';
export type { WarpTunnelProps } from './backgrounds/WarpTunnel';

export { ChromaGrid } from './backgrounds/ChromaGrid';
export type { ChromaGridProps } from './backgrounds/ChromaGrid';

export { ConstellationNet } from './backgrounds/ConstellationNet';
export type { ConstellationNetProps } from './backgrounds/ConstellationNet';

export { NeonRain } from './backgrounds/NeonRain';
export type { NeonRainProps } from './backgrounds/NeonRain';

export { TopographicLines } from './backgrounds/TopographicLines';
export type { TopographicLinesProps } from './backgrounds/TopographicLines';

export { MatrixRain } from './backgrounds/MatrixRain';
export type { MatrixRainProps } from './backgrounds/MatrixRain';

export { GlassKeys } from './backgrounds/GlassKeys';
export type { GlassKeysProps } from './backgrounds/GlassKeys';

export { GlitterWarp } from './backgrounds/GlitterWarp';
export type { GlitterWarpProps } from './backgrounds/GlitterWarp';

// Images & Galleries
export { ComparisonLens } from './images/ComparisonLens';
export type { ComparisonLensProps, ComparisonOrientation } from './images/ComparisonLens';

export { DraggableGrid, DEFAULT_GRID_ITEMS } from './images/DraggableGrid';
export type { DraggableGridProps, DraggableGridItem } from './images/DraggableGrid';

export { ParallaxCarousel, DEFAULT_CAROUSEL_SLIDES } from './images/ParallaxCarousel';
export type { ParallaxCarouselProps, ParallaxCarouselSlide } from './images/ParallaxCarousel';

export { PixelateHover } from './images/PixelateHover';
export type { PixelateHoverProps, PixelateMode } from './images/PixelateHover';

export { RotatingCards, DEFAULT_ROTATING_CARDS } from './images/RotatingCards';
export type { RotatingCardsProps, RotatingCardItem } from './images/RotatingCards';

export { InfiniteGallery, DEFAULT_INFINITE_GALLERY_ITEMS } from './images/InfiniteGallery';
export type { InfiniteGalleryProps, InfiniteGalleryItem } from './images/InfiniteGallery';

export { HoverPreviewList, DEFAULT_HOVER_PREVIEW_ITEMS } from './images/HoverPreviewList';
export type { HoverPreviewListProps, HoverPreviewItem } from './images/HoverPreviewList';

export { CircleGallery, DEFAULT_CIRCLE_GALLERY_ITEMS } from './images/CircleGallery';
export type { CircleGalleryProps, CircleGalleryItem } from './images/CircleGallery';

export { CircleStack, DEFAULT_CIRCLE_STACK_ITEMS } from './images/CircleStack';
export type { CircleStackProps, CircleStackItem } from './images/CircleStack';

export { PixelReveal } from './images/PixelReveal';
export type { PixelRevealProps, PixelRevealPattern } from './images/PixelReveal';

export { LiquidSwap } from './images/LiquidSwap';
export type { LiquidSwapProps, LiquidSwapPlate } from './images/LiquidSwap';

export { ShaderRevealCard } from './images/ShaderRevealCard';
export type { ShaderRevealCardProps } from './images/ShaderRevealCard';

export { AccordionGallery, DEFAULT_ACCORDION_GALLERY_ITEMS } from './images/AccordionGallery';
export type { AccordionGalleryProps, AccordionGalleryItem } from './images/AccordionGallery';

export { ZoomLoupe } from './images/ZoomLoupe';
export type { ZoomLoupeProps } from './images/ZoomLoupe';

export { ScrollStoryDeck, DEFAULT_SCROLL_STORY_CHAPTERS } from './images/ScrollStoryDeck';
export type { ScrollStoryDeckProps, ScrollStoryChapter } from './images/ScrollStoryDeck';

// Interface
export { DepthTiltCard, DepthLayer } from './interface/DepthTiltCard';
export type { DepthTiltCardProps, DepthLayerProps } from './interface/DepthTiltCard';

export { TerminalReplay, DEFAULT_TERMINAL_STEPS } from './interface/TerminalReplay';
export type { TerminalReplayProps, TerminalStep } from './interface/TerminalReplay';

export { WaveformPlayer } from './interface/WaveformPlayer';
export type { WaveformPlayerProps } from './interface/WaveformPlayer';

export { CodeMorph, DEFAULT_CODE_SNAPSHOTS } from './interface/CodeMorph';
export type { CodeMorphProps, CodeSnapshot } from './interface/CodeMorph';

export { AnimatedList, DEFAULT_LIST_EVENTS } from './interface/AnimatedList';
export type {
  AnimatedListProps,
  AnimatedListItem,
  AnimatedListEventKind,
} from './interface/AnimatedList';

export { SignaturePad } from './interface/SignaturePad';
export type { SignaturePadProps, SignaturePoint } from './interface/SignaturePad';

export { PipelineFlow } from './interface/PipelineFlow';
export type { PipelineFlowProps } from './interface/PipelineFlow';

export { InstrumentDial } from './interface/InstrumentDial';
export type { InstrumentDialProps } from './interface/InstrumentDial';

export { CardSpread, DEFAULT_SPREAD_CARDS } from './interface/CardSpread';
export type { CardSpreadProps, CardSpreadItem } from './interface/CardSpread';

export { BrowserWindow } from './interface/BrowserWindow';
export type { BrowserWindowProps, BrowserTabId } from './interface/BrowserWindow';

export { CreditCard3D } from './interface/CreditCard3D';
export type { CreditCard3DProps, CreditCardTier } from './interface/CreditCard3D';

export { ArcList, DEFAULT_ARC_ITEMS } from './interface/ArcList';
export type { ArcListProps, ArcListItem } from './interface/ArcList';

export { ParticleChart } from './interface/ParticleChart';
export type { ParticleChartProps, ParticleChartDatasetKey } from './interface/ParticleChart';

export { SignalMap } from './interface/SignalMap';
export type { SignalMapProps } from './interface/SignalMap';

export { DeviceMockup } from './interface/DeviceMockup';
export type { DeviceMockupProps, DeviceMockupType, DeviceMockupView } from './interface/DeviceMockup';

export { ClickStack, DEFAULT_CLICK_STACK_ITEMS } from './interface/ClickStack';
export type { ClickStackProps, ClickStackItem } from './interface/ClickStack';

export { ChromaCard } from './interface/ChromaCard';
export type { ChromaCardProps } from './interface/ChromaCard';

export { FrameBorder } from './interface/FrameBorder';
export type { FrameBorderProps } from './interface/FrameBorder';

export { StoryPlayer, DEFAULT_STORY_SLIDES } from './interface/StoryPlayer';
export type { StoryPlayerProps, StorySlide } from './interface/StoryPlayer';

export { SimpleGraph } from './interface/SimpleGraph';
export type { SimpleGraphProps, SimpleGraphDatasetKey } from './interface/SimpleGraph';

export { CommandDock, DEFAULT_COMMAND_DOCK_ITEMS } from './interface/CommandDock';
export type { CommandDockProps, CommandDockItem } from './interface/CommandDock';

// 3D & Tactile
export { TactileKeycaps, DEFAULT_KEYCAP_CLUSTER } from './tactile/TactileKeycaps';
export type {
  TactileKeycapsProps,
  KeycapSpec,
  KeycapSurfaceStyle,
} from './tactile/TactileKeycaps';

export { ScratchCard } from './tactile/ScratchCard';
export type { ScratchCardProps, ScratchFoilStyle } from './tactile/ScratchCard';

export { OrbitalSphere } from './tactile/OrbitalSphere';
export type { OrbitalSphereProps } from './tactile/OrbitalSphere';

export { LiquidOrb } from './tactile/LiquidOrb';
export type { LiquidOrbProps } from './tactile/LiquidOrb';

export { PageFlip, DEFAULT_FOLIO_LEAVES } from './tactile/PageFlip';
export type { PageFlipProps, PageFlipLeaf, FolioPageContent } from './tactile/PageFlip';

export { PinScreen } from './tactile/PinScreen';
export type { PinScreenProps } from './tactile/PinScreen';

export { ElasticSticker } from './tactile/ElasticSticker';
export type { ElasticStickerProps } from './tactile/ElasticSticker';

export { BlackHole } from './tactile/BlackHole';
export type { BlackHoleProps } from './tactile/BlackHole';

export { PhotonKnot } from './tactile/PhotonKnot';
export type { PhotonKnotProps } from './tactile/PhotonKnot';

export { ReceiptPrinter, DEFAULT_RECEIPT_LINES } from './tactile/ReceiptPrinter';
export type { ReceiptPrinterProps, ReceiptLineItem } from './tactile/ReceiptPrinter';

export { TumbleWall } from './tactile/TumbleWall';
export type { TumbleWallProps } from './tactile/TumbleWall';

export { PortalVortex } from './tactile/PortalVortex';
export type { PortalVortexProps } from './tactile/PortalVortex';

export { FogSphere } from './tactile/FogSphere';
export type { FogSphereProps } from './tactile/FogSphere';

export { ChromeOrbit } from './tactile/ChromeOrbit';
export type { ChromeOrbitProps } from './tactile/ChromeOrbit';

export { MagneticSwitch } from './tactile/MagneticSwitch';
export type { MagneticSwitchProps, MagneticSwitchStyle } from './tactile/MagneticSwitch';

export { SpinViewer } from './tactile/SpinViewer';
export type { SpinViewerProps } from './tactile/SpinViewer';

// Cursors
export { KineticCursor } from './cursors/KineticCursor';
export type { KineticCursorProps, KineticCursorMode } from './cursors/KineticCursor';

export { PixelMagnetCursor } from './cursors/PixelMagnetCursor';
export type { PixelMagnetCursorProps } from './cursors/PixelMagnetCursor';

export { GlassCursor } from './cursors/GlassCursor';
export type { GlassCursorProps } from './cursors/GlassCursor';

export { AsciiCursor } from './cursors/AsciiCursor';
export type { AsciiCursorProps } from './cursors/AsciiCursor';

export { DitherCursor } from './cursors/DitherCursor';
export type { DitherCursorProps } from './cursors/DitherCursor';

export { DraftingCursor } from './cursors/DraftingCursor';
export type { DraftingCursorProps } from './cursors/DraftingCursor';

export { LabelOrbitCursor } from './cursors/LabelOrbitCursor';
export type { LabelOrbitCursorProps } from './cursors/LabelOrbitCursor';

export { GyroscopeCursor } from './cursors/GyroscopeCursor';
export type { GyroscopeCursorProps } from './cursors/GyroscopeCursor';

export { ArcCursor } from './cursors/ArcCursor';
export type { ArcCursorProps } from './cursors/ArcCursor';

export { TesseraTrail } from './cursors/TesseraTrail';
export type { TesseraTrailProps } from './cursors/TesseraTrail';

export { RibbonPulseCursor } from './cursors/RibbonPulseCursor';
export type { RibbonPulseCursorProps } from './cursors/RibbonPulseCursor';

// AI & Agent UI
export { AgentReasoningTrace, DEFAULT_REASONING_STEPS } from './ai/AgentReasoningTrace';
export type {
  AgentReasoningTraceProps,
  ReasoningStep,
  ReasoningStepKind,
} from './ai/AgentReasoningTrace';

export { PromptComposer } from './ai/PromptComposer';
export type { PromptComposerProps, ComposerAttachment } from './ai/PromptComposer';

export { StreamingMarkdown } from './ai/StreamingMarkdown';
export type { StreamingMarkdownProps } from './ai/StreamingMarkdown';

export { VoiceWaveformOrb } from './ai/VoiceWaveformOrb';
export type { VoiceWaveformOrbProps, VoiceOrbState } from './ai/VoiceWaveformOrb';

export { ToolCallTimeline, DEFAULT_TOOL_CALLS } from './ai/ToolCallTimeline';
export type {
  ToolCallTimelineProps,
  ToolCallItem,
  ToolCallStatus,
} from './ai/ToolCallTimeline';

export { ModelCompareMatrix } from './ai/ModelCompareMatrix';
export type { ModelCompareMatrixProps, ComparePromptScenario } from './ai/ModelCompareMatrix';

export { ContextWindowMeter } from './ai/ContextWindowMeter';
export type { ContextWindowMeterProps } from './ai/ContextWindowMeter';

export { CitationSpotlight } from './ai/CitationSpotlight';
export type {
  CitationSpotlightProps,
  CitationSource,
  CitationClaimSegment,
} from './ai/CitationSpotlight';

// Controls & Forms
export { MagneticButton } from './controls/MagneticButton';
export type { MagneticButtonProps, MagneticButtonVariant } from './controls/MagneticButton';

export { SpringTabs, DEFAULT_SPRING_TABS } from './controls/SpringTabs';
export type {
  SpringTabsProps,
  SpringTabItem,
  SpringTabsIndicatorStyle,
} from './controls/SpringTabs';

export { SegmentedSlider } from './controls/SegmentedSlider';
export type { SegmentedSliderProps } from './controls/SegmentedSlider';

export { OtpCodeInput } from './controls/OtpCodeInput';
export type { OtpCodeInputProps } from './controls/OtpCodeInput';

export { CommandPalette, DEFAULT_COMMANDS } from './controls/CommandPalette';
export type { CommandPaletteProps, CommandPaletteItem } from './controls/CommandPalette';

export { TagTokenInput, DEFAULT_TAG_SUGGESTIONS } from './controls/TagTokenInput';
export type { TagTokenInputProps } from './controls/TagTokenInput';

export { RadialMenu, DEFAULT_RADIAL_ITEMS } from './controls/RadialMenu';
export type { RadialMenuProps, RadialMenuItem } from './controls/RadialMenu';

export { DateRangeStrip } from './controls/DateRangeStrip';
export type { DateRangeStripProps } from './controls/DateRangeStrip';

// Marketing & Sections
export { PricingMatrix, DEFAULT_PRICING_TIERS } from './blocks/PricingMatrix';
export type {
  PricingMatrixProps,
  PricingTier,
  PricingTierId,
} from './blocks/PricingMatrix';

export { BentoFeatureGrid } from './blocks/BentoFeatureGrid';
export type { BentoFeatureGridProps } from './blocks/BentoFeatureGrid';

export { ChangelogTimeline, DEFAULT_CHANGELOG_ENTRIES } from './blocks/ChangelogTimeline';
export type {
  ChangelogTimelineProps,
  ChangelogEntry,
  ChangelogCategory,
  ChangelogFilter,
  ChangelogDiffLine,
} from './blocks/ChangelogTimeline';

export { FaqAccordion, DEFAULT_FAQ_ITEMS } from './blocks/FaqAccordion';
export type { FaqAccordionProps, FaqItem } from './blocks/FaqAccordion';

export { MetricTickerBand, DEFAULT_METRIC_ITEMS } from './blocks/MetricTickerBand';
export type { MetricTickerBandProps, MetricTickerItem } from './blocks/MetricTickerBand';

export { TestimonialWall, DEFAULT_TESTIMONIALS } from './blocks/TestimonialWall';
export type { TestimonialWallProps, TestimonialItem } from './blocks/TestimonialWall';

export { HeroSplitShowcase } from './blocks/HeroSplitShowcase';
export type { HeroSplitShowcaseProps } from './blocks/HeroSplitShowcase';

export { ComparisonTable, DEFAULT_COMPARISON_ROWS } from './blocks/ComparisonTable';
export type {
  ComparisonTableProps,
  ComparisonRow,
  ComparisonCellValue,
} from './blocks/ComparisonTable';

// Data & Navigation
export { HeatmapCalendar } from './dataviz/HeatmapCalendar';
export type {
  HeatmapCalendarProps,
  HeatmapDay,
  HeatmapThreshold,
} from './dataviz/HeatmapCalendar';

export { RadialGaugeCluster } from './dataviz/RadialGaugeCluster';
export type {
  RadialGaugeClusterProps,
  RadialMetric,
  RadialMetricKey,
} from './dataviz/RadialGaugeCluster';

export { SparklineTable } from './dataviz/SparklineTable';
export type {
  SparklineTableProps,
  SparklineServiceRow,
  ServiceStatus,
  SortKey,
  SortDirection,
} from './dataviz/SparklineTable';

export { ToastStack } from './dataviz/ToastStack';
export type { ToastStackProps, ToastItem, ToastVariant } from './dataviz/ToastStack';

export { SplitResizablePane } from './dataviz/SplitResizablePane';
export type { SplitResizablePaneProps, SplitOrientation } from './dataviz/SplitResizablePane';

export { FileTreeExplorer } from './dataviz/FileTreeExplorer';
export type { FileTreeExplorerProps, FileTreeNode } from './dataviz/FileTreeExplorer';

export { StepperFlow } from './dataviz/StepperFlow';
export type { StepperFlowProps, StepperStepDef, StepperOrientation } from './dataviz/StepperFlow';

export { KanbanMiniBoard } from './dataviz/KanbanMiniBoard';
export type {
  KanbanMiniBoardProps,
  KanbanTask,
  KanbanColumnId,
  KanbanPriority,
} from './dataviz/KanbanMiniBoard';

// Wave 6 — DevTools & Code
export { DiffViewer, DEFAULT_DIFF_HUNKS } from './devtools/DiffViewer';
export type { DiffViewerProps, DiffViewMode, DiffLineType, DiffLine, DiffHunk } from './devtools/DiffViewer';
export { JsonTreeInspector, DEFAULT_INSPECTOR_JSON } from './devtools/JsonTreeInspector';
export type { JsonTreeInspectorProps, JsonPrimitive, JsonValue } from './devtools/JsonTreeInspector';
export { ApiRequestPlayground, DEFAULT_API_PRESETS } from './devtools/ApiRequestPlayground';
export type { ApiRequestPlaygroundProps, HttpMethod, ApiEndpointPreset } from './devtools/ApiRequestPlayground';
export { RegexTesterLab, DEFAULT_REGEX_PRESETS } from './devtools/RegexTesterLab';
export type { RegexTesterLabProps, RegexPreset, RegexMatchInfo } from './devtools/RegexTesterLab';
export { LogStreamConsole } from './devtools/LogStreamConsole';
export type { LogStreamConsoleProps, LogLevel, StructuredLogEntry } from './devtools/LogStreamConsole';
export { ShortcutCheatSheet, DEFAULT_SHORTCUTS } from './devtools/ShortcutCheatSheet';
export type { ShortcutCheatSheetProps, ShortcutOS, ShortcutCategory, ShortcutSpec } from './devtools/ShortcutCheatSheet';
export { CronScheduleBuilder, DEFAULT_CRON_PRESETS } from './devtools/CronScheduleBuilder';
export type { CronScheduleBuilderProps, CronPreset } from './devtools/CronScheduleBuilder';
export { EnvVaultEditor, DEFAULT_ENV_VARS } from './devtools/EnvVaultEditor';
export type { EnvVaultEditorProps, EnvVariable, EnvValidationCode } from './devtools/EnvVaultEditor';

// Wave 6 — Commerce & Fintech
export { CheckoutCardForm } from './commerce/CheckoutCardForm';
export type { CheckoutCardFormProps, CardNetwork, CheckoutStatus } from './commerce/CheckoutCardForm';
export { OrderBookDepth } from './commerce/OrderBookDepth';
export type { OrderBookDepthProps, OrderBookLevel, OrderBookSide } from './commerce/OrderBookDepth';
export { CryptoTickerTape, DEFAULT_TICKER_ASSETS } from './commerce/CryptoTickerTape';
export type { CryptoTickerTapeProps, TickerAsset } from './commerce/CryptoTickerTape';
export { InvoiceLedgerCard, DEFAULT_INVOICE_ITEMS } from './commerce/InvoiceLedgerCard';
export type { InvoiceLedgerCardProps, InvoiceLineItem, InvoiceStatus } from './commerce/InvoiceLedgerCard';
export { CartDrawerMini, DEFAULT_CART_ITEMS } from './commerce/CartDrawerMini';
export type { CartDrawerMiniProps, CartItem } from './commerce/CartDrawerMini';
export { SubscriptionUsageMeter, DEFAULT_USAGE_METRICS } from './commerce/SubscriptionUsageMeter';
export type { SubscriptionUsageMeterProps, UsageQuotaMetric, BillingCycle } from './commerce/SubscriptionUsageMeter';
export { CurrencyConverter } from './commerce/CurrencyConverter';
export type { CurrencyConverterProps, CurrencyCode, FxPairHistory } from './commerce/CurrencyConverter';
export { ProductVariantPicker } from './commerce/ProductVariantPicker';
export type { ProductVariantPickerProps, HardwareFinish, StorageCapacity } from './commerce/ProductVariantPicker';

// Wave 6 — Audio & Media
export { SpectrumAnalyzer } from './audio/SpectrumAnalyzer';
export type { SpectrumAnalyzerProps, SpectrumDisplayMode } from './audio/SpectrumAnalyzer';
export { StepSequencer } from './audio/StepSequencer';
export type { StepSequencerProps, SequencerPresetId, SequencerTrackId } from './audio/StepSequencer';
export { SynthPadXY } from './audio/SynthPadXY';
export type { SynthPadXYProps } from './audio/SynthPadXY';
export { AudioMixerRack } from './audio/AudioMixerRack';
export type { AudioMixerRackProps, MixerChannelConfig } from './audio/AudioMixerRack';
export { VideoTimelineScrubber } from './audio/VideoTimelineScrubber';
export type { VideoTimelineScrubberProps, TimelineClip, TimelineTrackId } from './audio/VideoTimelineScrubber';
export { EqualizerCurve } from './audio/EqualizerCurve';
export type { EqualizerCurveProps, EqPresetId, EqBand } from './audio/EqualizerCurve';
export { VinylTurntable } from './audio/VinylTurntable';
export type { VinylTurntableProps, TurntableRpm } from './audio/VinylTurntable';
export { OscilloscopeMonitor } from './audio/OscilloscopeMonitor';
export type { OscilloscopeMonitorProps, ScopeDisplayMode, HarmonicRatio } from './audio/OscilloscopeMonitor';

// Wave 6 — Spatial & Canvas Labs
export { BoidsFlockCanvas } from './spatial/BoidsFlockCanvas';
export type { BoidsFlockCanvasProps, BoidPointerMode } from './spatial/BoidsFlockCanvas';
export { GravityWellSim } from './spatial/GravityWellSim';
export type { GravityWellSimProps } from './spatial/GravityWellSim';
export { PendulumWave } from './spatial/PendulumWave';
export type { PendulumWaveProps, PendulumViewMode } from './spatial/PendulumWave';
export { VoronoiTessellation } from './spatial/VoronoiTessellation';
export type { VoronoiTessellationProps } from './spatial/VoronoiTessellation';
export { GameOfLifeGrid } from './spatial/GameOfLifeGrid';
export type { GameOfLifeGridProps, LifePreset } from './spatial/GameOfLifeGrid';
export { MagneticCompassField } from './spatial/MagneticCompassField';
export type { MagneticCompassFieldProps, MagneticFieldMode } from './spatial/MagneticCompassField';
export { LSystemBotany } from './spatial/LSystemBotany';
export type { LSystemBotanyProps, LSystemSpecies } from './spatial/LSystemBotany';
export { IsometricVoxelPad } from './spatial/IsometricVoxelPad';
export type { IsometricVoxelPadProps, VoxelPreset } from './spatial/IsometricVoxelPad';

// Wave 6 — Collaboration
export { LiveCursorPresence, DEFAULT_CURSOR_PEERS } from './collab/LiveCursorPresence';
export type { LiveCursorPresenceProps, CursorPeer } from './collab/LiveCursorPresence';
export { CommentPinBoard, DEFAULT_COMMENT_PINS } from './collab/CommentPinBoard';
export type { CommentPinBoardProps, CommentPin, CommentReply } from './collab/CommentPinBoard';
export { PresenceAvatarStack, DEFAULT_PRESENCE_MEMBERS } from './collab/PresenceAvatarStack';
export type { PresenceAvatarStackProps, PresenceMember, PresenceStatus, AvatarSize } from './collab/PresenceAvatarStack';
export { ActivityFeedStream, DEFAULT_ACTIVITY_EVENTS } from './collab/ActivityFeedStream';
export type { ActivityFeedStreamProps, ActivityEvent, ActivityCategory, ActivityFilter } from './collab/ActivityFeedStream';
export { PermissionMatrix, DEFAULT_CAPABILITIES, DEFAULT_MATRIX_STATE } from './collab/PermissionMatrix';
export type { PermissionMatrixProps, RoleId, CapabilityGroup, CapabilityDef, RolePermissionState } from './collab/PermissionMatrix';
export { NotificationCenter, DEFAULT_NOTIFICATIONS } from './collab/NotificationCenter';
export type { NotificationCenterProps, NotificationItem, NotificationCategory, NotificationTab } from './collab/NotificationCenter';
export { VersionHistoryRail, DEFAULT_VERSION_CHECKPOINTS } from './collab/VersionHistoryRail';
export type { VersionHistoryRailProps, VersionCheckpoint, VersionFileChange } from './collab/VersionHistoryRail';
export { ReactionPickerBar, DEFAULT_REACTIONS } from './collab/ReactionPickerBar';
export type { ReactionPickerBarProps, ReactionEntry, ReactionIconKey } from './collab/ReactionPickerBar';

// Wave 6 — Loaders & Motion
export { SkeletonShimmerCard } from './layouts/SkeletonShimmerCard';
export type { SkeletonShimmerCardProps, SkeletonVariant } from './layouts/SkeletonShimmerCard';
export { KineticSpinnerSet } from './layouts/KineticSpinnerSet';
export type { KineticSpinnerSetProps, SpinnerId, SpinnerViewMode } from './layouts/KineticSpinnerSet';
export { ProgressRingStepper, DEFAULT_PIPELINE_STAGES } from './layouts/ProgressRingStepper';
export type { ProgressRingStepperProps, PipelineStage } from './layouts/ProgressRingStepper';
export { MorphingModalDialog } from './layouts/MorphingModalDialog';
export type { MorphingModalDialogProps, MorphModalVariant } from './layouts/MorphingModalDialog';
export { ContextMenuSurface } from './layouts/ContextMenuSurface';
export type { ContextMenuSurfaceProps, ContextMenuItem, ContextMenuSubItem } from './layouts/ContextMenuSurface';
export { SpotlightSearchOverlay } from './layouts/SpotlightSearchOverlay';
export type { SpotlightSearchOverlayProps, SpotlightItem, SpotlightScope } from './layouts/SpotlightSearchOverlay';
export { MagneticNavRail } from './layouts/MagneticNavRail';
export type { MagneticNavRailProps, NavRailItem } from './layouts/MagneticNavRail';
export { EmptyStateCanvas } from './layouts/EmptyStateCanvas';
export type { EmptyStateCanvasProps, EmptyScenarioId } from './layouts/EmptyStateCanvas';

// Wave 7 — Optics & Shaders
export { PrismDispersionLab } from './optics/PrismDispersionLab';
export type { PrismDispersionLabProps } from './optics/PrismDispersionLab';
export { RaymarchSdfSculptor } from './optics/RaymarchSdfSculptor';
export type { RaymarchSdfSculptorProps } from './optics/RaymarchSdfSculptor';
export { LaserMirrorBench } from './optics/LaserMirrorBench';
export type { LaserMirrorBenchProps, LaserBenchPreset } from './optics/LaserMirrorBench';
export { ChromaticLensCard } from './optics/ChromaticLensCard';
export type { ChromaticLensCardProps } from './optics/ChromaticLensCard';
export { MoireInterferenceStudio } from './optics/MoireInterferenceStudio';
export type { MoireInterferenceStudioProps, MoirePatternMode } from './optics/MoireInterferenceStudio';
export { KaleidoscopeMirror } from './optics/KaleidoscopeMirror';
export type { KaleidoscopeMirrorProps } from './optics/KaleidoscopeMirror';
export { ReactionDiffusionPad } from './optics/ReactionDiffusionPad';
export type { ReactionDiffusionPadProps, ReactionDiffusionPreset } from './optics/ReactionDiffusionPad';
export { HolographicFoilBadge } from './optics/HolographicFoilBadge';
export type { HolographicFoilBadgeProps, FoilPalette } from './optics/HolographicFoilBadge';

// Wave 7 — Analog & Horology
export { SplitFlapBoard } from './mechanical/SplitFlapBoard';
export type { SplitFlapBoardProps, SplitFlapPresetId } from './mechanical/SplitFlapBoard';
export { NixieTubeClock } from './mechanical/NixieTubeClock';
export type { NixieTubeClockProps, NixieMode, NixieTone } from './mechanical/NixieTubeClock';
export { RotarySafeDial } from './mechanical/RotarySafeDial';
export type { RotarySafeDialProps } from './mechanical/RotarySafeDial';
export { AnalogVuConsole } from './mechanical/AnalogVuConsole';
export type { AnalogVuConsoleProps, VuWaveformId } from './mechanical/AnalogVuConsole';
export { ChronographWatch } from './mechanical/ChronographWatch';
export type { ChronographWatchProps } from './mechanical/ChronographWatch';
export { PatchBayMatrix } from './mechanical/PatchBayMatrix';
export type {
  PatchBayMatrixProps,
  OutputJackId,
  InputJackId,
  PatchPresetId,
  PatchCable,
} from './mechanical/PatchBayMatrix';
export { MechanicalCounterWheel } from './mechanical/MechanicalCounterWheel';
export type { MechanicalCounterWheelProps } from './mechanical/MechanicalCounterWheel';
export { FlipDotMatrix } from './mechanical/FlipDotMatrix';
export type { FlipDotMatrixProps, FlipDotMode, FlipDotFaceTheme } from './mechanical/FlipDotMatrix';

// Wave 7 — Micro-Games & Toys
export { LightsOutGrid } from './arcade/LightsOutGrid';
export type { LightsOutGridProps } from './arcade/LightsOutGrid';
export { SandPhysicsSandbox } from './arcade/SandPhysicsSandbox';
export type { SandPhysicsSandboxProps, SandTool, SandSeedPreset } from './arcade/SandPhysicsSandbox';
export { CircuitLogicSandbox } from './arcade/CircuitLogicSandbox';
export type { CircuitLogicSandboxProps, CircuitPresetId, LogicGateKind } from './arcade/CircuitLogicSandbox';
export { MiniSynthRhythmTap } from './arcade/MiniSynthRhythmTap';
export type { MiniSynthRhythmTapProps, RhythmDensity } from './arcade/MiniSynthRhythmTap';
export { MagnetMarbleMaze } from './arcade/MagnetMarbleMaze';
export type { MagnetMarbleMazeProps, MazeLayoutId } from './arcade/MagnetMarbleMaze';
export { TypingVelocityArena } from './arcade/TypingVelocityArena';
export type { TypingVelocityArenaProps, TypingSnippetId } from './arcade/TypingVelocityArena';
export { HexTilePathfinder } from './arcade/HexTilePathfinder';
export type { HexTilePathfinderProps, PathAlgorithm } from './arcade/HexTilePathfinder';
export { ElasticStringHarp } from './arcade/ElasticStringHarp';
export type { ElasticStringHarpProps, HarpTuningId } from './arcade/ElasticStringHarp';

// Wave 7 — Creative & Design Tools
export { CubicBezierEditor } from './creative/CubicBezierEditor';
export type { CubicBezierEditorProps, BezierPresetId, CubicBezierPoints } from './creative/CubicBezierEditor';
export { MeshGradientStudio } from './creative/MeshGradientStudio';
export type { MeshGradientStudioProps, MeshPaletteId } from './creative/MeshGradientStudio';
export { PixelSpriteEditor } from './creative/PixelSpriteEditor';
export type { PixelSpriteEditorProps, SpritePresetId, SpriteToolId } from './creative/PixelSpriteEditor';
export { TypographyScaleLab } from './creative/TypographyScaleLab';
export type { TypographyScaleLabProps, TypeScaleRatioId } from './creative/TypographyScaleLab';
export { ColorHarmonyWheel } from './creative/ColorHarmonyWheel';
export type { ColorHarmonyWheelProps, HarmonyMode } from './creative/ColorHarmonyWheel';
export { SvgPathMorphStudio } from './creative/SvgPathMorphStudio';
export type { SvgPathMorphStudioProps, MorphShapeId } from './creative/SvgPathMorphStudio';
export { GridBlueprintBuilder } from './creative/GridBlueprintBuilder';
export type { GridBlueprintBuilderProps, GridPresetId, GridTileSpec } from './creative/GridBlueprintBuilder';
export { NoiseTextureForge } from './creative/NoiseTextureForge';
export type { NoiseTextureForgeProps, NoiseModeId } from './creative/NoiseTextureForge';

// Wave 7 — Nodes & Visual Flows
export { NodeGraphEditor } from './nodes/NodeGraphEditor';
export type { NodeGraphEditorProps, GraphOp, GraphNode, GraphEdge } from './nodes/NodeGraphEditor';
export { StateMachineCanvas } from './nodes/StateMachineCanvas';
export type {
  StateMachineCanvasProps,
  FsmStateId,
  FsmEvent,
  TransitionLogEntry,
} from './nodes/StateMachineCanvas';
export { GitBranchVisualizer } from './nodes/GitBranchVisualizer';
export type { GitBranchVisualizerProps, GitCommitNode, GitBranchRef } from './nodes/GitBranchVisualizer';
export { ShaderNodePipeline } from './nodes/ShaderNodePipeline';
export type { ShaderNodePipelineProps, PipelineNodeId } from './nodes/ShaderNodePipeline';
export { RadialMindMap } from './nodes/RadialMindMap';
export type { RadialMindMapProps, MindMapNode } from './nodes/RadialMindMap';
export { DataFlowSankey } from './nodes/DataFlowSankey';
export type { DataFlowSankeyProps, SankeyDatasetId } from './nodes/DataFlowSankey';
export { DependencyOrbitGraph } from './nodes/DependencyOrbitGraph';
export type { DependencyOrbitGraphProps, DepNode, DepEdge } from './nodes/DependencyOrbitGraph';
export { DecisionTreeExplorer } from './nodes/DecisionTreeExplorer';
export type { DecisionTreeExplorerProps, DiagnosticScenario, DecisionNode } from './nodes/DecisionTreeExplorer';

// Wave 7 — Sci-Fi HUD & Telemetry
export { RadarSweepScope } from './telemetry/RadarSweepScope';
export type { RadarSweepScopeProps, RadarContact } from './telemetry/RadarSweepScope';
export { OrbitalGlobeTracker } from './telemetry/OrbitalGlobeTracker';
export type { OrbitalGlobeTrackerProps } from './telemetry/OrbitalGlobeTracker';
export { FlightAttitudeHud } from './telemetry/FlightAttitudeHud';
export type { FlightAttitudeHudProps } from './telemetry/FlightAttitudeHud';
export { SeismographDrum } from './telemetry/SeismographDrum';
export type { SeismographDrumProps } from './telemetry/SeismographDrum';
export { ThermalHeatmapMatrix } from './telemetry/ThermalHeatmapMatrix';
export type { ThermalHeatmapMatrixProps, ThermalPalette } from './telemetry/ThermalHeatmapMatrix';
export { SatelliteLinkTelemetry } from './telemetry/SatelliteLinkTelemetry';
export type { SatelliteLinkTelemetryProps } from './telemetry/SatelliteLinkTelemetry';
export { BiometricPulseMonitor } from './telemetry/BiometricPulseMonitor';
export type { BiometricPulseMonitorProps, BiometricPresetId } from './telemetry/BiometricPulseMonitor';
export { SystemTopologyMap } from './telemetry/SystemTopologyMap';
export type { SystemTopologyMapProps, TopologyNodeId, TopologyNodeStatus } from './telemetry/SystemTopologyMap';

// Wave 8 — AI & Agent UI Expansion (8 -> 32)
export { AgentSwarmBoard } from './ai/AgentSwarmBoard';
export type {
  AgentSwarmBoardProps,
  SwarmWorkerStatus,
  SwarmNodeId,
  SwarmWorkerNode,
  SwarmEdge,
} from './ai/AgentSwarmBoard';
export { ToolApprovalCard } from './ai/ToolApprovalCard';
export type {
  ToolApprovalCardProps,
  ToolRiskTier,
  ToolKind,
  ApprovalDecision,
  ToolApprovalRequest,
  ApprovalAuditEntry,
} from './ai/ToolApprovalCard';
export { AgentPlanChecklist } from './ai/AgentPlanChecklist';
export type { AgentPlanChecklistProps, PlanStepStatus, AgentPlanStep } from './ai/AgentPlanChecklist';
export { McpServerInspector } from './ai/McpServerInspector';
export type {
  McpServerInspectorProps,
  McpTransport,
  McpToolParam,
  McpToolDef,
  McpServerDef,
} from './ai/McpServerInspector';
export { AgentDiffPatchCard } from './ai/AgentDiffPatchCard';
export type {
  AgentDiffPatchCardProps,
  HunkDecision,
  DiffLineItem,
  DiffHunkItem,
} from './ai/AgentDiffPatchCard';
export { TerminalAgentStream } from './ai/TerminalAgentStream';
export type {
  TerminalAgentStreamProps,
  TerminalStreamLineKind,
  TerminalStreamLine,
  TerminalCommandStep,
} from './ai/TerminalAgentStream';
export { ArtifactSplitPreview } from './ai/ArtifactSplitPreview';
export type {
  ArtifactSplitPreviewProps,
  ArtifactViewMode,
  ArtifactRevisionId,
  ArtifactRevision,
} from './ai/ArtifactSplitPreview';
export { AgentMemoryGraph } from './ai/AgentMemoryGraph';
export type { AgentMemoryGraphProps, MemoryCategory, MemoryNodeData } from './ai/AgentMemoryGraph';

export { ChatBranchNavigator } from './ai/ChatBranchNavigator';
export type { ChatBranchNavigatorProps, ChatBranchNode } from './ai/ChatBranchNavigator';
export { MultimodalAttachmentBar } from './ai/MultimodalAttachmentBar';
export type {
  MultimodalAttachmentBarProps,
  AttachmentModality,
  MultimodalAttachment,
} from './ai/MultimodalAttachmentBar';
export { PromptTemplateLibrary } from './ai/PromptTemplateLibrary';
export type {
  PromptTemplateLibraryProps,
  PromptDomain,
  PromptTemplateSpec,
} from './ai/PromptTemplateLibrary';
export { TokenSpeedTelemetry } from './ai/TokenSpeedTelemetry';
export type { TokenSpeedTelemetryProps, SpeedTierId } from './ai/TokenSpeedTelemetry';
export { RagRetrievalInspector } from './ai/RagRetrievalInspector';
export type {
  RagRetrievalInspectorProps,
  RagPassage,
  RagQueryScenario,
} from './ai/RagRetrievalInspector';
export { AiSuggestionChips } from './ai/AiSuggestionChips';
export type {
  AiSuggestionChipsProps,
  SuggestionIntent,
  SuggestionChipItem,
} from './ai/AiSuggestionChips';
export { StructuredOutputSchema } from './ai/StructuredOutputSchema';
export type {
  StructuredOutputSchemaProps,
  SchemaFieldType,
  SchemaFieldSpec,
} from './ai/StructuredOutputSchema';
export { VoiceConversationDock } from './ai/VoiceConversationDock';
export type { VoiceConversationDockProps, VoiceDockState } from './ai/VoiceConversationDock';

export { LlmArenaBattle } from './ai/LlmArenaBattle';
export type {
  LlmArenaBattleProps,
  ArenaVoteChoice,
  ArenaModelSpec,
  ArenaMatchup,
} from './ai/LlmArenaBattle';
export { EvalBenchmarkMatrix } from './ai/EvalBenchmarkMatrix';
export type {
  EvalBenchmarkMatrixProps,
  BenchmarkSuiteId,
  EvalCaseCell,
} from './ai/EvalBenchmarkMatrix';
export { ModelRouterFlow } from './ai/ModelRouterFlow';
export type { ModelRouterFlowProps, RouterLaneId, RouterTestQuery } from './ai/ModelRouterFlow';
export { GuardrailShieldPanel } from './ai/GuardrailShieldPanel';
export type {
  GuardrailShieldPanelProps,
  GuardrailPayloadKind,
  DetectorId,
  DetectorVerdict,
  GuardrailPayloadPreset,
} from './ai/GuardrailShieldPanel';
export { TokenCostEstimator } from './ai/TokenCostEstimator';
export type { TokenCostEstimatorProps, ModelTierId } from './ai/TokenCostEstimator';
export { EmbeddingClusterMap } from './ai/EmbeddingClusterMap';
export type {
  EmbeddingClusterMapProps,
  EmbeddingClusterId,
  EmbeddingNode,
} from './ai/EmbeddingClusterMap';
export { AgentLoopMonitor } from './ai/AgentLoopMonitor';
export type { AgentLoopMonitorProps, AgentStepSample } from './ai/AgentLoopMonitor';
export { FineTuneLossCurve } from './ai/FineTuneLossCurve';
export type { FineTuneLossCurveProps, TrainingRunId } from './ai/FineTuneLossCurve';
