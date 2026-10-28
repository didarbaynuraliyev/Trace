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

export type Item = ArrayItem | MapItem | SetItem | VarsItem | SeqItem | GridItem | CallsItem;

export interface Frame {
  line: number | null;
  note: string;
  label?: string;
  items: Item[];
}
