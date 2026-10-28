import type { HeapNode, Rep, TraceStep } from '../api/types';
import { newLayout, StructureScanner, type StructureLayout } from './autoStructures';
import type { ArrayItem, CallsItem, Frame, GridItem, Item, MapItem, Scalar, SeqItem, SetItem, Value, VarsItem } from './types';

type Heap = Record<string, HeapNode>;
type Snapshot = Map<string, string>;

const POINTER_NAMES = new Set([
  'i', 'j', 'k', 'l', 'r', 'lo', 'hi', 'mid', 'left', 'right', 'start', 'end', 'slow', 'fast',
  'p', 'q', 'idx', 'index', 'pos', 'ptr', 'low', 'high', 'begin', 'cur', 'curr', 'prev', 'next',
]);
const POINTER_SUFFIX = /(Idx|Index|Ptr|Pos)$/;
const PRIMITIVE_ARRAY = /^(int|long|short|byte|char|boolean|double|float)\[\]$/;
const MAX_GRID = 30;

const isRef = (rep: Rep): rep is { r: string } => typeof rep === 'object' && rep !== null && 'r' in rep;
const isChar = (rep: Rep): rep is { ch: string } => typeof rep === 'object' && rep !== null && 'ch' in rep;

export function autoFrames(steps: TraceStep[]): Frame[] {
  let previous: Snapshot = new Map();
  const layout = newLayout();
  return steps.map((step) => {
    const builder = new FrameBuilder(step, previous, layout);
    const frame = builder.build();
    previous = builder.snapshot;
    return frame;
  });
}

class FrameBuilder {
  readonly snapshot: Snapshot = new Map();
  private readonly wide: Item[] = [];
  private readonly small: Item[] = [];
  private readonly vars: VarsItem = { kind: 'vars', id: 'auto-vars', label: 'variables', vars: [], marks: {}, sticky: {} };
  private readonly structures: StructureScanner;
  private changed: string[] = [];

  constructor(
    private readonly step: TraceStep,
    private readonly previous: Snapshot,
    layout: StructureLayout,
  ) {
    this.structures = new StructureScanner(step.heap, layout, (rep) => scalarOf(rep, step.heap));
  }

  build(): Frame {
    for (const frame of [...this.step.stack].reverse()) {
      for (const rep of Object.values(frame.locals ?? {})) this.structures.scan(rep);
    }
    const locals = this.locals();
    for (const [, rep] of locals) this.structures.scan(rep);
    for (const [name, rep] of locals) this.add(name, rep);
    this.attachPointers(locals);
    const structures = this.structures.items();
    structures.forEach((item) => this.markStructure(item));
    const items: Item[] = [...structures, ...this.wide];
    if (this.vars.vars.length) items.push(this.vars);
    items.push(...this.small);
    if (this.step.stack.length > 1) items.push(this.calls());
    return { line: this.step.line, note: this.note(), items };
  }

  private markStructure(item: Item) {
    const values: [string, unknown][] =
      item.kind === 'linked' ? item.nodes.map((n) => [n.id, n.value])
        : item.kind === 'tree' ? Object.entries(item.nodes).map(([id, n]) => [id, n.value])
          : item.kind === 'graph' ? item.nodes.map((n) => [n.id, n.label]) : [];
    if (!('marks' in item)) return;
    for (const [id, value] of values) {
      const key = `node:${id}`;
      const before = this.previous.get(key);
      const text = JSON.stringify(value);
      this.snapshot.set(key, text);
      if (before === undefined && this.previous.size > 0) (item.marks as Record<string, string>)[id] = 'found';
      else if (before !== undefined && before !== text) (item.marks as Record<string, string>)[id] = 'active';
    }
  }

  private locals(): [string, Rep][] {
    const top = this.step.stack[0];
    const entries = Object.entries(top?.locals ?? {});
    const self = entries.find(([name]) => name === 'this')?.[1];
    const rest = entries.filter(([name]) => name !== 'this');
    if (self === undefined || !isRef(self)) return rest;
    const fields = Object.entries(this.step.heap[self.r]?.f ?? {});
    return [...fields, ...rest];
  }

  private add(name: string, rep: Rep) {
    if (this.structures.owns(rep)) return this.structures.point(name, rep);
    if (typeof rep === 'string' && rep.length > 1) return this.addArray(name, rep.split(''), 'chars');
    if (!isRef(rep)) return this.addVar(name, scalarOf(rep, this.step.heap));
    const node = this.step.heap[rep.r];
    if (!node) return this.addVar(name, '…');
    this.addNode(name, node, rep.r);
  }

  private addNode(name: string, node: HeapNode, id: string) {
    const heap = this.step.heap;
    const items = (node.v as Rep[] | undefined) ?? [];
    switch (node.k) {
      case 'array':
        if (node.type.endsWith('[][]')) return this.addGrid(name, items);
        return this.addArray(name, cellsOf(node, heap), node.type.startsWith('char') ? 'chars' : 'cells');
      case 'list':
        return this.addArray(name, items.map((x) => scalarOf(x, heap)), 'cells');
      case 'pq':
        return this.addArray(`${name} (heap order)`, items.map((x) => scalarOf(x, heap)), 'cells');
      case 'str':
        return this.addArray(name, String(node.v ?? '').split(''), 'chars');
      case 'set':
        return this.addSet(name, items.map((x) => scalarOf(x, heap)));
      case 'map':
        return this.addMap(name, (node.v as [Rep, Rep][]) ?? []);
      case 'deque':
      case 'stack':
        return this.addSeq(name, node.k === 'stack' ? 'stack' : 'queue', items.map((x) => valueOf(x, heap)));
      case 'obj':
        return this.addVar(name, describe({ r: id }, heap));
      default:
        return this.addVar(name, String(node.v ?? node.type));
    }
  }

  private addVar(name: string, value: Value) {
    this.vars.vars.push([name, value]);
    if (this.track(name, value)) {
      this.vars.marks[name] = 'active';
      this.changed.push(`${name} = ${display(value)}`);
    }
  }

  private addArray(name: string, values: Scalar[], style: ArrayItem['style']) {
    const item: ArrayItem = {
      kind: 'array', id: `auto-${name}`, label: name, style, values, pointers: {}, range: null, fills: {}, marks: {}, sticky: {},
    };
    const before = this.previous.get(name);
    this.track(name, values);
    if (before) {
      const old = JSON.parse(before) as Scalar[];
      values.forEach((v, i) => {
        if (i < old.length && old[i] !== v) item.marks[i] = 'active';
      });
    }
    this.wide.push(item);
  }

  private addGrid(name: string, rows: Rep[]) {
    const cells = rows.slice(0, MAX_GRID).map((row) => {
      const node = isRef(row) ? this.step.heap[row.r] : undefined;
      return node ? cellsOf(node, this.step.heap).slice(0, MAX_GRID) : [scalarOf(row, this.step.heap)];
    });
    const item: GridItem = { kind: 'grid', id: `auto-${name}`, label: name, cells, pointers: {}, marks: {}, sticky: {} };
    const before = this.previous.get(name);
    this.track(name, cells);
    if (before) {
      const old = JSON.parse(before) as Scalar[][];
      cells.forEach((row, r) => row.forEach((v, c) => {
        if (old[r] && old[r][c] !== v) item.marks[`${r},${c}`] = 'active';
      }));
    }
    this.wide.push(item);
  }

  private addSet(name: string, values: Scalar[]) {
    const item: SetItem = { kind: 'set', id: `auto-${name}`, label: name, values, marks: {}, sticky: {} };
    const before = new Set((JSON.parse(this.previous.get(name) ?? '[]') as Scalar[]).map(String));
    if (this.previous.has(name)) values.filter((v) => !before.has(String(v))).forEach((v) => (item.marks[String(v)] = 'found'));
    this.track(name, values);
    this.small.push(item);
  }

  private addMap(name: string, entries: [Rep, Rep][]) {
    const heap = this.step.heap;
    const resolved: [Scalar, Value][] = entries.map(([k, v]) => [scalarOf(k, heap), valueOf(v, heap)]);
    const item: MapItem = { kind: 'map', id: `auto-${name}`, label: name, entries: resolved, marks: {}, sticky: {} };
    const before = new Map(JSON.parse(this.previous.get(name) ?? '[]') as [Scalar, Value][]);
    if (this.previous.has(name)) {
      for (const [k, v] of resolved) {
        const key = [...before.keys()].find((x) => String(x) === String(k));
        if (key === undefined) item.marks[String(k)] = 'found';
        else if (JSON.stringify(before.get(key)) !== JSON.stringify(v)) item.marks[String(k)] = 'active';
      }
    }
    this.track(name, resolved);
    this.small.push(item);
  }

  private addSeq(name: string, kind: SeqItem['kind'], values: Value[]) {
    this.track(name, values);
    this.small.push({ kind, id: `auto-${name}`, label: name, values, marks: {}, sticky: {} });
  }

  private attachPointers(locals: [string, Rep][]) {
    const primary = this.wide.find((item): item is ArrayItem => item.kind === 'array');
    for (const [name, rep] of locals) {
      if (!primary || typeof rep !== 'number' || !Number.isInteger(rep)) continue;
      if (!POINTER_NAMES.has(name) && !POINTER_SUFFIX.test(name)) continue;
      if (rep >= 0 && rep <= primary.values.length) primary.pointers[name] = rep;
    }
  }

  private calls(): CallsItem {
    return {
      kind: 'calls', id: 'auto-calls', label: 'call stack',
      frames: this.step.stack.map((f, i) => ({ method: f.method, line: f.line, active: i === 0 })),
    };
  }

  private note(): string {
    const method = this.step.stack[0]?.method ?? '';
    if (this.step.event === 'return') return `${method}() returns ${describe(this.step.ret ?? null, this.step.heap)}`;
    if (this.step.event === 'exception') return `Exception thrown: ${this.step.exception ?? 'unknown'}`;
    const changes = this.changed.slice(0, 4).join(', ');
    return changes ? `Line ${this.step.line}: ${changes}` : `Line ${this.step.line}`;
  }

  private track(name: string, value: unknown): boolean {
    const text = JSON.stringify(value);
    const changed = this.previous.get(name) !== text;
    this.snapshot.set(name, text);
    return changed;
  }
}

function cellsOf(node: HeapNode, heap: Heap): Scalar[] {
  const values = (node.v as Rep[] | undefined) ?? [];
  if (PRIMITIVE_ARRAY.test(node.type)) return values as Scalar[];
  return values.map((x) => scalarOf(x, heap));
}

function scalarOf(rep: Rep, heap: Heap): Scalar {
  if (rep === null || typeof rep !== 'object') return rep;
  if (isChar(rep)) return rep.ch;
  return describe(rep, heap);
}

function valueOf(rep: Rep, heap: Heap): Value {
  if (!isRef(rep)) return scalarOf(rep, heap);
  const node = heap[rep.r];
  if (node && (node.k === 'list' || node.k === 'array' || node.k === 'set' || node.k === 'deque' || node.k === 'stack')) {
    return cellsOf(node, heap);
  }
  return describe(rep, heap);
}

export function describe(rep: Rep, heap: Heap, depth = 0): string {
  if (rep === null) return 'null';
  if (typeof rep === 'string') return `"${rep}"`;
  if (typeof rep !== 'object') return String(rep);
  if (isChar(rep)) return `'${rep.ch}'`;
  const node = heap[rep.r];
  if (!node) return '…';
  if (depth > 2) return node.type;
  const items = (node.v as Rep[] | undefined) ?? [];
  switch (node.k) {
    case 'map':
      return `{${(items as unknown as [Rep, Rep][]).map(([k, v]) => `${describe(k, heap, depth + 1)}=${describe(v, heap, depth + 1)}`).join(', ')}}`;
    case 'str':
    case 'text':
      return String(node.v ?? '');
    case 'obj':
      return node.f && 'val' in node.f ? `${node.type}(${describe(node.f.val, heap, depth + 1)})` : node.type;
    default:
      return `[${(PRIMITIVE_ARRAY.test(node.type) ? items.map(String) : items.map((x) => describe(x, heap, depth + 1))).join(', ')}]`;
  }
}

function display(value: Value): string {
  return Array.isArray(value) ? `[${value.join(', ')}]` : String(value);
}
