import type { Frame, Mark, Scalar, Value } from './types';

export interface ArrayHandle {
  readonly values: readonly Scalar[];
  readonly length: number;
  get(index: number): Scalar;
  set(index: number, value: Scalar): ArrayHandle;
  setAll(values: readonly Scalar[]): ArrayHandle;
  push(value: Scalar): ArrayHandle;
  pop(): Scalar | undefined;
  swap(i: number, j: number): ArrayHandle;
  pointer(name: string, index: number | null): ArrayHandle;
  mark(index: number | readonly number[], mark: Mark): ArrayHandle;
  keep(index: number | readonly number[], mark: Mark | null): ArrayHandle;
  range(lo: number | null, hi?: number): ArrayHandle;
  fill(index: number, level: number): ArrayHandle;
}

export interface MapHandle {
  readonly size: number;
  readonly keys: readonly Scalar[];
  readonly entries: readonly (readonly [Scalar, Value])[];
  get(key: Scalar): Value | undefined;
  has(key: Scalar): boolean;
  set(key: Scalar, value: Value): MapHandle;
  delete(key: Scalar): MapHandle;
  clear(): MapHandle;
  mark(key: Scalar, mark: Mark): MapHandle;
  keep(key: Scalar, mark: Mark | null): MapHandle;
}

export interface SetHandle {
  readonly size: number;
  readonly values: readonly Scalar[];
  has(value: Scalar): boolean;
  add(value: Scalar): SetHandle;
  delete(value: Scalar): SetHandle;
  clear(): SetHandle;
  mark(value: Scalar, mark: Mark): SetHandle;
  keep(value: Scalar, mark: Mark | null): SetHandle;
}

export interface VarsHandle {
  get(name: string): Value | undefined;
  set(name: string, value: Value): VarsHandle;
  mark(name: string, mark: Mark): VarsHandle;
}

export interface SeqHandle {
  readonly values: readonly Value[];
  readonly length: number;
  push(value: Value): SeqHandle;
  pop(): Value | undefined;
  shift(): Value | undefined;
  peek(): Value | undefined;
  peekEnd(): Value | undefined;
  popBack(): Value | undefined;
  unshift(value: Value): SeqHandle;
  mark(index: number, mark: Mark): SeqHandle;
}

export interface GridHandle {
  readonly rows: number;
  readonly cols: number;
  get(r: number, c: number): Scalar;
  set(r: number, c: number, value: Scalar): GridHandle;
  mark(r: number, c: number, mark: Mark): GridHandle;
  keep(r: number, c: number, mark: Mark | null): GridHandle;
  pointer(name: string, r: number | null, c?: number): GridHandle;
}

export interface LinkedHandle {
  readonly ids: readonly string[];
  add(value: Scalar, at?: { row?: number; col?: number }): string;
  chain(values: readonly Scalar[], row?: number): string[];
  value(id: string): Scalar;
  setValue(id: string, value: Scalar): LinkedHandle;
  next(id: string): string | null;
  setNext(id: string, next: string | null): LinkedHandle;
  prev(id: string): string | null;
  setPrev(id: string, prev: string | null): LinkedHandle;
  random(id: string): string | null;
  setRandom(id: string, target: string | null): LinkedHandle;
  move(id: string, at: { row?: number; col?: number }): LinkedHandle;
  remove(id: string): LinkedHandle;
  pointer(name: string, id: string | null): LinkedHandle;
  mark(id: string | readonly string[], mark: Mark): LinkedHandle;
  keep(id: string | readonly string[], mark: Mark | null): LinkedHandle;
}

export interface TreeHandle {
  readonly root: string | null;
  readonly ids: readonly string[];
  add(value: Scalar): string;
  setRoot(id: string | null): TreeHandle;
  value(id: string): Scalar;
  setValue(id: string, value: Scalar): TreeHandle;
  left(id: string): string | null;
  right(id: string): string | null;
  setLeft(id: string, child: string | null): TreeHandle;
  setRight(id: string, child: string | null): TreeHandle;
  children(id: string): readonly (string | null)[];
  addChild(parent: string, value: Scalar, edge?: string): string;
  child(parent: string, edge: string): string | null;
  setLevelOrder(values: readonly (Scalar | null)[]): string[];
  remove(id: string): TreeHandle;
  pointer(name: string, id: string | null): TreeHandle;
  mark(id: string | readonly string[], mark: Mark): TreeHandle;
  keep(id: string | readonly string[], mark: Mark | null): TreeHandle;
}

export interface GraphHandle {
  readonly nodes: readonly string[];
  node(id: string | number, label?: Scalar, at?: { x: number; y: number }): GraphHandle;
  edge(from: string | number, to: string | number, weight?: Scalar): GraphHandle;
  removeEdge(from: string | number, to: string | number): GraphHandle;
  hasEdge(from: string | number, to: string | number): boolean;
  badge(id: string | number, text: Scalar | null): GraphHandle;
  pointer(name: string, id: string | number | null): GraphHandle;
  mark(id: string | number | readonly (string | number)[], mark: Mark): GraphHandle;
  keep(id: string | number | readonly (string | number)[], mark: Mark | null): GraphHandle;
  markEdge(from: string | number, to: string | number, mark: Mark): GraphHandle;
  keepEdge(from: string | number, to: string | number, mark: Mark | null): GraphHandle;
}

export interface Viz {
  array(label: string, values: readonly Scalar[], options?: { style?: 'cells' | 'bars' | 'chars' }): ArrayHandle;
  map(label: string): MapHandle;
  set(label: string): SetHandle;
  vars(label?: string): VarsHandle;
  stack(label: string): SeqHandle;
  queue(label: string): SeqHandle;
  grid(
    label: string,
    cells: readonly (readonly Scalar[])[],
    options?: { rowLabels?: string[]; colLabels?: string[] },
  ): GridHandle;
  linked(label: string): LinkedHandle;
  tree(label: string, levelOrder?: readonly (Scalar | null)[], options?: { mode?: 'binary' | 'nary' }): TreeHandle;
  graph(label: string, options?: { directed?: boolean }): GraphHandle;
  frame(line: number | null, note: string, label?: string): Frame;
}

export type TraceFn<I> = (input: I, viz: Viz) => Generator<Frame, unknown, void>;
