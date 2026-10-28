import type { ArrayHandle, GridHandle, MapHandle, SeqHandle, SetHandle, VarsHandle, Viz } from './api';
import { graphHandle, linkedHandle, treeHandle } from './structures';
import type {
  ArrayItem,
  Frame,
  GraphItem,
  GridItem,
  Item,
  LinkedItem,
  MapItem,
  Mark,
  Scalar,
  SeqItem,
  SetItem,
  TreeItem,
  Value,
  VarsItem,
} from './types';

type MarkTable<K extends string | number> = Partial<Record<K, Mark>>;

function setMark<K extends string | number>(table: MarkTable<K>, key: K, mark: Mark | null) {
  if (mark === null) delete table[key];
  else table[key] = mark;
}

const list = (i: number | readonly number[]): readonly number[] => (typeof i === 'number' ? [i] : i);
const keyOf = (k: Scalar) => String(k);

export function createViz(): Viz {
  const items: Item[] = [];
  const add = <T extends Item>(item: T): T => {
    items.push(item);
    return item;
  };
  const id = () => `item-${items.length}`;
  const marked = { marks: {}, sticky: {} };
  return {
    array: (label, values, options) =>
      arrayHandle(add<ArrayItem>({
        kind: 'array', id: id(), label, style: options?.style ?? 'cells', values: [...values],
        pointers: {}, range: null, fills: {}, ...structuredClone(marked),
      })),
    map: (label) => mapHandle(add<MapItem>({ kind: 'map', id: id(), label, entries: [], ...structuredClone(marked) })),
    set: (label) => setHandle(add<SetItem>({ kind: 'set', id: id(), label, values: [], ...structuredClone(marked) })),
    vars: (label = 'variables') =>
      varsHandle(add<VarsItem>({ kind: 'vars', id: id(), label, vars: [], ...structuredClone(marked) })),
    stack: (label) => seqHandle(add<SeqItem>({ kind: 'stack', id: id(), label, values: [], ...structuredClone(marked) })),
    queue: (label) => seqHandle(add<SeqItem>({ kind: 'queue', id: id(), label, values: [], ...structuredClone(marked) })),
    grid: (label, cells, options) =>
      gridHandle(add<GridItem>({
        kind: 'grid', id: id(), label, cells: cells.map((row) => [...row]), pointers: {},
        rowLabels: options?.rowLabels, colLabels: options?.colLabels, ...structuredClone(marked),
      })),
    linked: (label) =>
      linkedHandle(add<LinkedItem>({
        kind: 'linked', id: id(), label, nodes: [], next: {}, prev: {}, random: {}, pointers: {}, ...structuredClone(marked),
      })),
    tree: (label, levelOrder = [], options) =>
      treeHandle(add<TreeItem>({
        kind: 'tree', id: id(), label, mode: options?.mode ?? 'binary', root: null, nodes: {}, pointers: {},
        ...structuredClone(marked),
      }), levelOrder),
    graph: (label, options) =>
      graphHandle(add<GraphItem>({
        kind: 'graph', id: id(), label, directed: options?.directed ?? false, nodes: [], edges: [], edgeMarks: {},
        edgeSticky: {}, badges: {}, pointers: {}, ...structuredClone(marked),
      })),
    frame: (line, note, label) => snapshot(items, line, note, label),
  };
}

function snapshot(items: Item[], line: number | null, note: string, label?: string): Frame {
  const frame: Frame = { line, note, items: structuredClone(items) };
  if (label) frame.label = label;
  for (const item of items) {
    if ('marks' in item) item.marks = {};
    if (item.kind === 'graph') item.edgeMarks = {};
  }
  return frame;
}

function arrayHandle(item: ArrayItem): ArrayHandle {
  const h: ArrayHandle = {
    get values() { return item.values; },
    get length() { return item.values.length; },
    get: (i) => item.values[i],
    set(i, value) { item.values[i] = value; return h; },
    setAll(values) {
      item.values = [...values];
      return h;
    },
    push(value) { item.values.push(value); return h; },
    pop: () => item.values.pop(),
    swap(i, j) {
      [item.values[i], item.values[j]] = [item.values[j], item.values[i]];
      return h;
    },
    pointer(name, index) {
      if (index === null) delete item.pointers[name];
      else item.pointers[name] = index;
      return h;
    },
    mark(i, mark) { list(i).forEach((k) => setMark(item.marks, k, mark)); return h; },
    keep(i, mark) { list(i).forEach((k) => setMark(item.sticky, k, mark)); return h; },
    range(lo, hi) { item.range = lo === null ? null : [lo, hi ?? lo]; return h; },
    fill(i, level) { item.fills[i] = level; return h; },
  };
  return h;
}

function mapHandle(item: MapItem): MapHandle {
  const find = (k: Scalar) => item.entries.findIndex(([key]) => key === k);
  const h: MapHandle = {
    get size() { return item.entries.length; },
    get keys() { return item.entries.map(([k]) => k); },
    get entries() { return item.entries.map(([k, v]) => [k, cloneValue(v)] as const); },
    get: (k) => item.entries[find(k)]?.[1],
    has: (k) => find(k) >= 0,
    set(k, value) {
      const at = find(k);
      if (at >= 0) item.entries[at] = [k, cloneValue(value)];
      else item.entries.push([k, cloneValue(value)]);
      return h;
    },
    delete(k) {
      const at = find(k);
      if (at >= 0) item.entries.splice(at, 1);
      return h;
    },
    clear() { item.entries = []; return h; },
    mark(k, mark) { setMark(item.marks, keyOf(k), mark); return h; },
    keep(k, mark) { setMark(item.sticky, keyOf(k), mark); return h; },
  };
  return h;
}

function setHandle(item: SetItem): SetHandle {
  const h: SetHandle = {
    get size() { return item.values.length; },
    get values() { return item.values; },
    has: (v) => item.values.includes(v),
    add(v) {
      if (!item.values.includes(v)) item.values.push(v);
      return h;
    },
    delete(v) { item.values = item.values.filter((x) => x !== v); return h; },
    clear() { item.values = []; return h; },
    mark(v, mark) { setMark(item.marks, keyOf(v), mark); return h; },
    keep(v, mark) { setMark(item.sticky, keyOf(v), mark); return h; },
  };
  return h;
}

function varsHandle(item: VarsItem): VarsHandle {
  const h: VarsHandle = {
    get: (name) => item.vars.find(([n]) => n === name)?.[1],
    set(name, value) {
      const at = item.vars.findIndex(([n]) => n === name);
      if (at >= 0) item.vars[at] = [name, cloneValue(value)];
      else item.vars.push([name, cloneValue(value)]);
      return h;
    },
    mark(name, mark) { setMark(item.marks, name, mark); return h; },
  };
  return h;
}

function seqHandle(item: SeqItem): SeqHandle {
  const top = () => item.values.length - 1;
  const h: SeqHandle = {
    get values() { return item.values; },
    get length() { return item.values.length; },
    push(value) { item.values.push(cloneValue(value)); return h; },
    pop: () => item.values.pop(),
    shift: () => item.values.shift(),
    peek: () => (item.kind === 'stack' ? item.values[top()] : item.values[0]),
    peekEnd: () => (item.kind === 'stack' ? item.values[0] : item.values[top()]),
    popBack: () => item.values.pop(),
    unshift(value) { item.values.unshift(cloneValue(value)); return h; },
    mark(index, mark) { setMark(item.marks, index, mark); return h; },
  };
  return h;
}

function gridHandle(item: GridItem): GridHandle {
  const cell = (r: number, c: number) => `${r},${c}`;
  const h: GridHandle = {
    get rows() { return item.cells.length; },
    get cols() { return item.cells[0]?.length ?? 0; },
    get: (r, c) => item.cells[r][c],
    set(r, c, value) { item.cells[r][c] = value; return h; },
    mark(r, c, mark) { setMark(item.marks, cell(r, c), mark); return h; },
    keep(r, c, mark) { setMark(item.sticky, cell(r, c), mark); return h; },
    pointer(name, r, c) {
      if (r === null || c === undefined) delete item.pointers[name];
      else item.pointers[name] = [r, c];
      return h;
    },
  };
  return h;
}

function cloneValue(value: Value): Value {
  return Array.isArray(value) ? [...value] : value;
}
