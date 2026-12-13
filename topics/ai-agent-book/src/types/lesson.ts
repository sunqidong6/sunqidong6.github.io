// ============================================================================
// 《深入理解 AI Agent》交互式可视化教程 — 统一数据契约 Schema
// ============================================================================

export type ChapterColor = 'sage' | 'blue' | 'violet' | 'amber' | 'coral' | 'teal';

export type LessonLevel = '入门' | '核心' | '进阶';

export type StepBadge = 'PROBLEM' | 'MECHANISM' | 'SOLUTION' | 'INSIGHT' | 'RECAP';

export type CalloutKind = 'idea' | 'tip' | 'warn';

export type DiffKind = 'add' | 'change' | 'remove';

export type KpiStatus = 'neutral' | 'good' | 'warn' | 'bad';

export type SourceLanguage = 'py' | 'json' | 'yaml' | 'text';

export type StageTone = 'neutral' | 'green' | 'violet' | 'blue' | 'orange' | 'rose';

export type IsoNodeTone = StageTone | 'dark';

export type AccentTone = 'green' | 'violet' | 'blue' | 'orange' | 'rose';

// ----------------------------------------------------------------------------
// 1A. 2.5D 立体架构流图 (1000 x 560 归一化画布)
// ----------------------------------------------------------------------------

export interface IsoNodeMeter {
  value: number; // 0..100
  label: string;
  status?: 'good' | 'warn' | 'bad';
}

export interface IsoNode {
  id: string;
  x: number;
  y: number;
  label: string;
  sublabel?: string;
  icon?:
    | 'brain'
    | 'cpu'
    | 'terminal'
    | 'file'
    | 'edit'
    | 'layers'
    | 'queue'
    | 'shield'
    | 'loop'
    | 'sparkles'
    | 'database'
    | 'code'
    | 'user'
    | 'git-branch'
    | 'package'
    | 'zap'
    | 'wrench'
    | 'search'
    | 'message'
    | 'box'
    | 'clock'
    | 'alert'
    | 'check'
    | 'plug'
    | 'eye'
    | 'scale';
  tone: IsoNodeTone;
  size?: 'sm' | 'md' | 'lg' | 'platform';
  meter?: IsoNodeMeter;
  active?: boolean;
  dimmed?: boolean;
  badge?: string;
}

export interface IsoZone {
  id?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  tone?: StageTone;
  dashed?: boolean;
}

export interface IsoEdge {
  id?: string;
  from: string;
  to: string;
  via?: [number, number][];
  label?: string;
  packetColor?: AccentTone | 'neutral';
  packetCount?: number;
  packetSpeed?: number;
  dashed?: boolean;
  curved?: boolean;
  status?: 'normal' | 'active' | 'error' | 'dimmed';
}

export interface IsoCallout {
  x: number;
  y: number;
  text: string;
  tone?: StageTone;
}

export interface IsoMiniChart {
  title: string;
  xLabel: string;
  yLabel: string;
  points: [number, number][];
  highlightIndex?: number;
  highlightLabel?: string;
  tone?: AccentTone;
}

export interface IsoFlowScene {
  kind: 'iso-flow';
  title?: string;
  nodes: IsoNode[];
  zones?: IsoZone[];
  edges: IsoEdge[];
  callouts?: IsoCallout[];
  miniChart?: IsoMiniChart;
}

// ----------------------------------------------------------------------------
// 1B. 树形与轨迹终端视图 (记忆树 / 上下文分叉 / 多 Agent 委派树)
// ----------------------------------------------------------------------------

export type TreeNodeKind =
  | 'root'
  | 'user'
  | 'agent'
  | 'tool'
  | 'memory'
  | 'summary'
  | 'eval'
  | 'subagent';

export type TreeNodeStatus = 'active' | 'abandoned' | 'compacted' | 'highlight' | 'new';

export interface TreeNode {
  id: string;
  tag: string;
  parentId?: string;
  x: number;
  y: number;
  kind: TreeNodeKind;
  label: string;
  sublabel?: string;
  status?: TreeNodeStatus;
  badge?: string;
}

export interface TreeEdge {
  from: string;
  to: string;
  kind?: 'parent' | 'summary_link' | 'handoff';
  label?: string;
  animated?: boolean;
}

export interface TreeAnnotation {
  x: number;
  y: number;
  text: string;
  tone?: AccentTone;
}

export interface TreeTerminalLine {
  id: string;
  text: string;
  highlight?: boolean;
  muted?: boolean;
}

export interface TreeTerminalPanel {
  title: string;
  lines: TreeTerminalLine[];
}

export interface TreeScene {
  kind: 'tree';
  title?: string;
  nodes: TreeNode[];
  edges?: TreeEdge[];
  annotations?: TreeAnnotation[];
  terminal?: TreeTerminalPanel;
}

// ----------------------------------------------------------------------------
// 1C. Token 切片 / KV Cache 命中 / 压缩截断 / 曲线对比视图
// ----------------------------------------------------------------------------

export type TokenSegmentTone = StageTone | 'muted';

export interface TokenSegment {
  id: string;
  label: string;
  tokens: number;
  tone: TokenSegmentTone;
  cached?: boolean;
  invalidated?: boolean;
  dropped?: boolean;
  delta?: boolean;
}

export interface TokenTrack {
  id: string;
  title: string;
  subtitle?: string;
  totalBudget: number;
  totalIsInput?: boolean; // Cumulative input rather than a context window limit.
  usedTokens: number;
  cacheHitEnd?: number;
  cutPointPos?: number;
  cutPointLabel?: string;
  reserveTokens?: number;
  segments: TokenSegment[];
}

export interface TokenCalloutBadge {
  label: string;
  value: string;
  tone: AccentTone;
}

export interface TokenMiniChartSeries {
  label: string;
  tone: AccentTone;
  points: [number, number][];
}

export interface TokenMiniChart {
  title: string;
  xLabel: string;
  yLabel: string;
  series: TokenMiniChartSeries[];
  highlightX?: number;
  highlightNote?: string;
}

export interface TokenSlicesScene {
  kind: 'token-slices';
  title?: string;
  tracks: TokenTrack[];
  calloutBadges?: TokenCalloutBadge[];
  miniChart?: TokenMiniChart;
}

// ----------------------------------------------------------------------------
// 1D. 时序泳道 / 异步事件 / 并行工具 / RL Rollout 视图
// ----------------------------------------------------------------------------

export interface SwimlaneLane {
  id: string;
  label: string;
  sublabel?: string;
  tone?: StageTone;
}

export interface SwimlaneTick {
  pos: number; // 0..100
  label: string;
}

export type SwimlaneBarStatus =
  | 'running'
  | 'done'
  | 'blocked'
  | 'error'
  | 'parallel'
  | 'queued';

export interface SwimlaneBar {
  id: string;
  laneId: string;
  start: number; // 0..100
  end: number; // 0..100
  label: string;
  sublabel?: string;
  tone: StageTone;
  status?: SwimlaneBarStatus;
  orderBadge?: string;
}

export interface SwimlaneEvent {
  id: string;
  laneId: string;
  pos: number;
  label: string;
  tone: AccentTone;
  emphasized?: boolean;
}

export interface SwimlaneConnector {
  fromPos: number;
  fromLaneId: string;
  toPos: number;
  toLaneId: string;
  label?: string;
  dashed?: boolean;
}

export interface SwimlanePhaseBand {
  start: number;
  end: number;
  label: string;
  tone?: 'neutral' | 'green' | 'violet' | 'blue' | 'orange';
}

export interface SwimlaneScene {
  kind: 'swimlane';
  title?: string;
  lanes: SwimlaneLane[];
  ticks: SwimlaneTick[];
  bars: SwimlaneBar[];
  events?: SwimlaneEvent[];
  connectors?: SwimlaneConnector[];
  phaseBands?: SwimlanePhaseBand[];
}

export type StageScene = IsoFlowScene | TreeScene | TokenSlicesScene | SwimlaneScene;

// ----------------------------------------------------------------------------
// 2. 课程与章节结构
// ----------------------------------------------------------------------------

export interface LessonObjective {
  id: string;
  text: string;
  completedAtStep: number;
}

export interface StepCallout {
  kind: CalloutKind;
  title?: string;
  text: string;
}

export interface StepDiff {
  kind: DiffKind;
  text: string;
}

export interface SourceDrawer {
  title: string;
  filePath: string;
  githubUrl: string;
  language: SourceLanguage;
  code: string;
  caption?: string;
}

export interface RecapRow {
  question: string;
  decision: string;
  because: string;
}

export interface StepKpi {
  label: string;
  value: string;
  status?: KpiStatus;
}

export interface StepLegendItem {
  color: string;
  label: string;
  dashed?: boolean;
}

export interface LessonStep {
  stepNumber: number;
  shortLabel: string;
  badge: StepBadge;
  title: string;
  takeaway: string;
  paragraphs: string[];
  callout?: StepCallout;
  diffs?: StepDiff[];
  sourceDrawer?: SourceDrawer;
  recapTable?: RecapRow[];
  kpis: StepKpi[];
  legend?: StepLegendItem[];
  scene: StageScene;
}

export interface Lesson {
  id: string;
  slug: string;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  bookRef: string;
  lessonIndexInChapter: number;
  totalInChapter: number;
  title: string;
  subtitle: string;
  durationMin: number;
  level: LessonLevel;
  objectives: LessonObjective[];
  steps: LessonStep[];
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  bookSpan: string;
  color: ChapterColor;
  lessons: Lesson[];
}

// ----------------------------------------------------------------------------
// 3. 速查表结构 (覆盖全书 1–10 章核心决策与架构图)
// ----------------------------------------------------------------------------

export interface CheatsheetLink {
  label: string;
  lessonSlug: string;
  stepNumber?: number;
}

export interface CheatsheetCard {
  title: string;
  badge?: string;
  tone?: StageTone;
  points: string[];
  link?: CheatsheetLink;
}

export interface CheatsheetTable {
  headers: string[];
  rows: string[][];
}

export interface CheatsheetSection {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  color: ChapterColor;
  scene?: StageScene;
  cards?: CheatsheetCard[];
  table?: CheatsheetTable;
  links?: CheatsheetLink[];
}
