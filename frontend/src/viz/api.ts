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
  mark(index: number | number[], mark: Mark): ArrayHandle;
  keep(index: number | number[], mark: Mark | null): ArrayHandle;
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
  frame(line: number | null, note: string, label?: string): Frame;
}

export type TraceFn<I> = (input: I, viz: Viz) => Generator<Frame, unknown, void>;
