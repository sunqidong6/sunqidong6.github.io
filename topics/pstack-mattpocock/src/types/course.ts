export type Tone = 'green' | 'purple' | 'blue' | 'orange' | 'gray';

export interface KpiPill {
  label: string;
  value: string;
  tone: Tone;
}

export interface StateDiffItem {
  key: string;
  before?: string;
  after: string;
  tone?: Tone;
}

export interface FlowGroup {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: Tone;
}

export interface FlowNode {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: Tone;
  active?: boolean;
  dimmed?: boolean;
  detail?: string;
}

export interface FlowEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  tone?: Tone;
  dashed?: boolean;
  animated?: boolean;
  curveOffset?: number;
}

export interface FlowScene {
  kind: 'flow';
  figId: string;
  subtitle?: string;
  groups?: FlowGroup[];
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface SwimlaneLane {
  id: string;
  title: string;
  tag?: string;
  tone: Tone;
}

export interface SwimlaneBlock {
  id: string;
  laneId: string;
  col: number;
  span?: number;
  title: string;
  subtitle?: string;
  badge?: string;
  tone: Tone;
  active?: boolean;
  dimmed?: boolean;
  detail?: string;
}

export interface SwimlaneLink {
  id: string;
  fromBlock: string;
  toBlock: string;
  label?: string;
  tone?: Tone;
  dashed?: boolean;
  animated?: boolean;
}

export interface SwimlaneScene {
  kind: 'swimlane';
  figId: string;
  subtitle?: string;
  columns: string[];
  lanes: SwimlaneLane[];
  blocks: SwimlaneBlock[];
  links?: SwimlaneLink[];
}

export interface BarSegment {
  label: string;
  value: number;
  tone: Tone;
  note?: string;
}

export interface BarRow {
  id: string;
  label: string;
  sublabel?: string;
  totalLabel: string;
  segments: BarSegment[];
}

export interface BarCallout {
  title: string;
  value: string;
  note: string;
  tone: Tone;
}

export interface BarCompareScene {
  kind: 'bars';
  figId: string;
  subtitle?: string;
  unit: string;
  rows: BarRow[];
  legend: { label: string; tone: Tone }[];
  callouts: BarCallout[];
}

export interface TreeNodeItem {
  id: string;
  title: string;
  subtitle?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: Tone;
  active?: boolean;
  dimmed?: boolean;
  detail?: string;
}

export interface TreeEdgeItem {
  id: string;
  from: string;
  to: string;
  label?: string;
  tone?: Tone;
  animated?: boolean;
}

export interface TerminalLine {
  kind: 'cmd' | 'ok' | 'warn' | 'dim' | 'heading' | 'item';
  text: string;
}

export interface TreeTerminalScene {
  kind: 'tree';
  figId: string;
  subtitle?: string;
  treeTitle: string;
  nodes: TreeNodeItem[];
  edges: TreeEdgeItem[];
  terminalTitle: string;
  terminalTag?: string;
  terminalLines: TerminalLine[];
}

export type SceneSpec = FlowScene | SwimlaneScene | BarCompareScene | TreeTerminalScene;

export interface QuizQuestion {
  id: string;
  chapterSlug: string;
  scenario: string;
  question: string;
  options: { id: string; text: string }[];
  correctId: string;
  explanation: string;
  sourceExcerptId?: string;
}

export interface StepSpec {
  id: string;
  stepNum: number;
  title: string;
  shortTitle: string;
  summary: string;
  explanation: string[];
  takeaway: string;
  kpis: KpiPill[];
  diffs: StateDiffItem[];
  excerptIds: string[];
  scene: SceneSpec;
}

export interface ChapterSpec {
  slug: string;
  number: string;
  title: string;
  tagline: string;
  tone: Tone;
  steps: StepSpec[];
}

export interface CatalogEntry {
  id: string;
  repo: 'mattpocock' | 'pstack';
  kind: 'skill' | 'router' | 'principle' | 'playbook' | 'agent';
  name: string;
  bucket: string;
  invocation: 'user-only' | 'model+user' | 'routed-by-mode' | 'subagent-type';
  description: string;
  relPath: string;
  lines: number;
  url: string;
  recommendedCore: boolean;
}

export interface SourceExcerpt {
  id: string;
  repo: 'mattpocock' | 'pstack';
  label: string;
  relPath: string;
  startLine: number;
  endLine: number;
  url: string;
  code: string;
}
