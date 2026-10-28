export type Scalar = number | string | boolean | null;
export type Value = Scalar | Scalar[];

export type Mark = 'active' | 'compare' | 'found' | 'done' | 'bad' | 'muted';

interface Marked<K extends string | number> {
  marks: Partial<Record<K, Mark>>;
  sticky: Partial<Record<K, Mark>>;
}

export interface ArrayItem extends Marked<number> {
  kind: 'array';
  id: string;
  label: string;
  style: 'cells' | 'bars' | 'chars';
  values: Scalar[];
  pointers: Record<string, number>;
  range: [number, number] | null;
  fills: Record<number, number>;
}

export interface MapItem extends Marked<string> {
  kind: 'map';
  id: string;
  label: string;
  entries: [Scalar, Value][];
}

export interface SetItem extends Marked<string> {
  kind: 'set';
  id: string;
  label: string;
  values: Scalar[];
}

export interface VarsItem extends Marked<string> {
  kind: 'vars';
  id: string;
  label: string;
  vars: [string, Value][];
}

export interface SeqItem extends Marked<number> {
  kind: 'stack' | 'queue';
  id: string;
  label: string;
  values: Value[];
}

export interface GridItem extends Marked<string> {
  kind: 'grid';
  id: string;
  label: string;
  cells: Scalar[][];
  pointers: Record<string, [number, number]>;
  rowLabels?: string[];
  colLabels?: string[];
}

export interface CallsItem {
  kind: 'calls';
  id: string;
  label: string;
  frames: { method: string; line: number; active: boolean }[];
}

export interface LinkedNode {
  id: string;
  value: Scalar;
  row: number;
  col: number;
}

export interface LinkedItem extends Marked<string> {
  kind: 'linked';
  id: string;
  label: string;
  nodes: LinkedNode[];
  next: Record<string, string | null>;
  prev: Record<string, string | null>;
  random: Record<string, string | null>;
  pointers: Record<string, string>;
}

export interface TreeNodeData {
  value: Scalar;
  children: (string | null)[];
  edge?: string;
}

export interface TreeItem extends Marked<string> {
  kind: 'tree';
  id: string;
  label: string;
  mode: 'binary' | 'nary';
  root: string | null;
  nodes: Record<string, TreeNodeData>;
  pointers: Record<string, string>;
}

export interface GraphEdge {
  from: string;
  to: string;
  weight?: Scalar;
}

export interface GraphItem extends Marked<string> {
  kind: 'graph';
  id: string;
  label: string;
  directed: boolean;
  nodes: { id: string; label: string; x?: number; y?: number }[];
  edges: GraphEdge[];
  edgeMarks: Partial<Record<string, Mark>>;
  edgeSticky: Partial<Record<string, Mark>>;
  badges: Record<string, string>;
  pointers: Record<string, string>;
}

export type Item =
  | ArrayItem
  | MapItem
  | SetItem
  | VarsItem
  | SeqItem
  | GridItem
  | CallsItem
  | LinkedItem
  | TreeItem
  | GraphItem;

export interface Frame {
  line: number | null;
  note: string;
  label?: string;
  items: Item[];
}
