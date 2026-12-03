import type { ArrayHandle, Frame, GridHandle, MapHandle, TraceFn, VarsHandle, Viz } from '@viz';

type Arg = number | string | string[];

interface Sheet {
  v: Viz;
  width: number;
  values: number[];
  sources: Map<number, number>[];
  dependents: Set<number>[];
  grid: GridHandle;
  sums: MapHandle;
  usedBy: MapHandle;
  order: ArrayHandle;
  vars: VarsHandle;
  labelled: boolean;
}

const nameOf = (s: Sheet, cell: number) => `${String.fromCharCode(65 + (cell % s.width))}${Math.floor(cell / s.width) + 1}`;
const cellAt = (s: Sheet, row: number, column: string) => (row - 1) * s.width + (column.charCodeAt(0) - 65);
const parse = (s: Sheet, name: string) => cellAt(s, Number(name.slice(1)), name[0]);
const sorted = (cells: Iterable<number>) => [...cells].sort((a, b) => a - b);

function formula(s: Sheet, cell: number): string {
  const parts = [...s.sources[cell]].map(([src, count]) => `${nameOf(s, src)}${count > 1 ? `×${count}` : ''}`);
  return parts.length <= 6 ? parts.join(' + ') : `${parts.length} cells`;
}

function arithmetic(s: Sheet, cell: number): string {
  const parts = [...s.sources[cell]].map(([src, count]) => (count > 1 ? `${s.values[src]}×${count}` : `${s.values[src]}`));
  return parts.length <= 6 ? parts.join(' + ') : `the sum of ${parts.length} cells`;
}

function show(s: Sheet, cell: number, mark?: 'active' | 'found') {
  const r = Math.floor(cell / s.width);
  const c = cell % s.width;
  s.grid.set(r, c, s.sources[cell].size > 0 ? `Σ ${s.values[cell]}` : s.values[cell]);
  if (mark) s.grid.mark(r, c, mark);
}

function markCells(s: Sheet, cells: Iterable<number>, mark: 'compare' | 'done') {
  for (const cell of cells) s.grid.mark(Math.floor(cell / s.width), cell % s.width, mark);
}

function evaluate(s: Sheet, cell: number): number {
  let total = 0;
  for (const [src, count] of s.sources[cell]) total = (total + Math.imul(s.values[src], count)) | 0;
  return total;
}

function syncUsedBy(s: Sheet, source: number) {
  const readers = sorted(s.dependents[source]).map((c) => nameOf(s, c));
  if (readers.length === 0) s.usedBy.delete(nameOf(s, source));
  else s.usedBy.set(nameOf(s, source), readers.join(', '));
}

function* detach(s: Sheet, cell: number): Generator<Frame, void, void> {
  if (s.sources[cell].size === 0) return;
  const old = [...s.sources[cell].keys()];
  const text = formula(s, cell);
  for (const source of old) {
    s.dependents[source].delete(cell);
    syncUsedBy(s, source);
  }
  s.sources[cell].clear();
  s.sums.delete(nameOf(s, cell));
  markCells(s, old, 'compare');
  show(s, cell, 'active');
  yield s.v.frame(
    55,
    `${nameOf(s, cell)} was the sum ${text}. It stops following those cells, so it is removed from their "used by" lists.`,
  );
}

function* visit(s: Sheet, cell: number, seen: boolean[], finished: number[]): Generator<Frame, void, void> {
  seen[cell] = true;
  markCells(s, [cell], 'compare');
  const readers = sorted(s.dependents[cell]);
  yield s.v.frame(
    80,
    readers.length === 0
      ? `Visit ${nameOf(s, cell)}: no sum reads it.`
      : `Visit ${nameOf(s, cell)}: it is read by ${readers.map((c) => nameOf(s, c)).join(', ')}.`,
  );
  for (const next of readers) {
    if (!seen[next]) {
      yield* visit(s, next, seen, finished);
    } else {
      markCells(s, [next], 'done');
      yield s.v.frame(
        82,
        `${nameOf(s, cell)} also feeds ${nameOf(s, next)}, which is already visited. Skip it: each cell is listed once, however many paths lead to it.`,
      );
    }
  }
  finished.push(cell);
  s.order.push(nameOf(s, cell));
  yield s.v.frame(86, `${nameOf(s, cell)} is finished: every cell that depends on it is already on the list.`);
}

function* refreshDownstream(s: Sheet, cell: number): Generator<Frame, void, void> {
  s.order.setAll([]);
  if (s.dependents[cell].size === 0) {
    yield s.v.frame(67, `No sum reads ${nameOf(s, cell)}, so nothing else has to change.`);
    return;
  }
  const finished: number[] = [];
  yield* visit(s, cell, new Array<boolean>(s.values.length).fill(false), finished);
  finished.reverse();
  const downstream = finished.slice(1);
  s.order.setAll(finished.map((c) => nameOf(s, c))).keep(0, 'muted');
  const insight: boolean = !s.labelled && downstream.length >= 2;
  s.labelled ||= insight;
  yield s.v.frame(
    76,
    `Reverse the finish order and drop ${nameOf(s, cell)} itself: ${downstream.map((c) => nameOf(s, c)).join(', ')}. Every cell now comes after all the cells it reads.`,
    insight ? 'insight' : undefined,
  );
  for (let k = 0; k < downstream.length; k++) {
    const next = downstream[k];
    const before = s.values[next];
    const parts = arithmetic(s, next);
    s.values[next] = evaluate(s, next);
    markCells(s, s.sources[next].keys(), 'compare');
    show(s, next, 'active');
    s.order.keep(k + 1, 'done').mark(k + 1, 'active');
    yield s.v.frame(
      68,
      `${nameOf(s, next)} = ${formula(s, next)} = ${parts} = ${s.values[next]}${
        before === s.values[next] ? ' (unchanged)' : ` (was ${before})`
      }. Its sources are already fresh, so this is its only update.`,
    );
  }
}

function addRange(s: Sheet, cell: number, range: string): number[] {
  const corners = range.split(':');
  const from = parse(s, corners[0]);
  const to = parse(s, corners[corners.length - 1]);
  const covered: number[] = [];
  for (let r = Math.floor(from / s.width); r <= Math.floor(to / s.width); r++) {
    for (let c = from % s.width; c <= to % s.width; c++) {
      const source = r * s.width + c;
      covered.push(source);
      s.sources[cell].set(source, (s.sources[cell].get(source) ?? 0) + 1);
      s.dependents[source].add(cell);
      syncUsedBy(s, source);
    }
  }
  return covered;
}

function* setSum(s: Sheet, cell: number, ranges: string[]): Generator<Frame, number, void> {
  yield* detach(s, cell);
  for (const range of ranges) {
    const covered = addRange(s, cell, range);
    s.sums.set(nameOf(s, cell), formula(s, cell)).mark(nameOf(s, cell), 'active');
    markCells(s, covered, 'compare');
    const repeated = covered.filter((c) => (s.sources[cell].get(c) ?? 0) > 1).map((c) => nameOf(s, c));
    yield s.v.frame(
      45,
      `"${range}" covers ${covered.length <= 6 ? covered.map((c) => nameOf(s, c)).join(', ') : `${covered.length} cells`}.${
        repeated.length > 0 ? ` ${repeated.join(', ')} ${repeated.length === 1 ? 'is' : 'are'} now covered more than once and count${repeated.length === 1 ? 's' : ''} each time.` : ''
      } Each covered cell also records that ${nameOf(s, cell)} reads it.`,
    );
  }
  const parts = arithmetic(s, cell);
  s.values[cell] = evaluate(s, cell);
  markCells(s, s.sources[cell].keys(), 'compare');
  show(s, cell, 'active');
  yield s.v.frame(33, `${nameOf(s, cell)} = ${formula(s, cell)} = ${parts} = ${s.values[cell]}.`);
  yield* refreshDownstream(s, cell);
  return s.values[cell];
}

const trace: TraceFn<{ ops: string[]; args: Arg[][] }> = function* ({ ops, args }, v) {
  const describe = (i: number) => {
    const [row, column, extra] = args[i] as [number, string, Arg?];
    if (i === 0) return `new(${row}, ${column})`;
    const name = `${column}${row}`;
    if (ops[i] === 'setValue') return `setValue(${name}, ${extra})`;
    if (ops[i] === 'setSum') return `setSum(${name}, ${(extra as string[]).join(' ')})`;
    return `getValue(${name})`;
  };
  const calls = v.array('calls', ops.map((_, i) => describe(i)));
  const rows = args[0][0] as number;
  const width = (args[0][1] as string).charCodeAt(0) - 64;
  const grid = v.grid(
    'sheet  (Σ marks a live sum)',
    Array.from({ length: rows }, () => new Array<number>(width).fill(0)),
    {
      rowLabels: Array.from({ length: rows }, (_, r) => String(r + 1)),
      colLabels: Array.from({ length: width }, (_, c) => String.fromCharCode(65 + c)),
    },
  );
  const sums = v.map('sums  (cell → what it adds)');
  const usedBy = v.map('used by  (cell → sums that read it)');
  const order = v.array('update order', []);
  const vars = v.vars();
  const size = rows * width;
  const s: Sheet = {
    v,
    width,
    values: new Array<number>(size).fill(0),
    sources: Array.from({ length: size }, () => new Map<number, number>()),
    dependents: Array.from({ length: size }, () => new Set<number>()),
    grid,
    sums,
    usedBy,
    order,
    vars,
    labelled: false,
  };
  const out: (number | null)[] = [null];

  calls.pointer('op', 0).keep(0, 'done');
  yield v.frame(10, `A ${rows} × ${width} sheet. Every cell starts at 0 and no sum reads anything yet.`);

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    const [row, column, extra] = args[i] as [number, string, Arg?];
    const cell = cellAt(s, row, column);
    if (ops[i] === 'getValue') {
      show(s, cell, 'found');
      vars.set('returns', s.values[cell]).mark('returns', 'found');
      out.push(s.values[cell]);
      yield v.frame(
        24,
        `${nameOf(s, cell)} holds ${s.values[cell]}.${s.sources[cell].size > 0 ? ' It is a live sum, but every change was already pushed into it, so reading costs O(1).' : ''}`,
      );
    } else if (ops[i] === 'setValue') {
      yield* detach(s, cell);
      s.values[cell] = extra as number;
      show(s, cell, 'active');
      yield v.frame(19, `Store ${extra} in ${nameOf(s, cell)}.`);
      yield* refreshDownstream(s, cell);
      out.push(null);
    } else {
      const value = yield* setSum(s, cell, extra as string[]);
      show(s, cell, 'found');
      vars.set('returns', value).mark('returns', 'found');
      out.push(value);
      yield v.frame(35, `setSum returns ${nameOf(s, cell)}'s new value, ${value}.`);
    }
    calls.keep(i, 'done');
  }
  return out;
};

export default trace;
