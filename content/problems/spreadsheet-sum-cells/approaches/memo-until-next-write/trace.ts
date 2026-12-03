import type { Frame, GridHandle, MapHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

type Arg = number | string | string[];

interface Sheet {
  v: Viz;
  width: number;
  values: number[];
  sources: Map<number, number>[];
  cached: number[];
  cachedAt: number[];
  version: number;
  grid: GridHandle;
  sums: MapHandle;
  stack: SeqHandle;
  vars: VarsHandle;
  work: { sums: number };
}

const nameOf = (s: Sheet, cell: number) => `${String.fromCharCode(65 + (cell % s.width))}${Math.floor(cell / s.width) + 1}`;
const cellAt = (s: Sheet, row: number, column: string) => (row - 1) * s.width + (column.charCodeAt(0) - 65);
const parse = (s: Sheet, name: string) => cellAt(s, Number(name.slice(1)), name[0]);
const rc = (s: Sheet, cell: number): [number, number] => [Math.floor(cell / s.width), cell % s.width];

function formula(s: Sheet, cell: number): string {
  const parts = [...s.sources[cell]].map(([src, count]) => `${nameOf(s, src)}${count > 1 ? `×${count}` : ''}`);
  return parts.length <= 6 ? parts.join(' + ') : `${parts.length} cells`;
}

function show(s: Sheet, cell: number) {
  const [r, c] = rc(s, cell);
  if (s.sources[cell].size === 0) s.grid.set(r, c, s.values[cell]);
  else s.grid.set(r, c, s.cachedAt[cell] === s.version ? `Σ ${s.cached[cell]}` : 'Σ ?');
}

function showAll(s: Sheet) {
  for (let cell = 0; cell < s.values.length; cell++) show(s, cell);
}

function* bump(s: Sheet, line: number, what: string): Generator<Frame, void, void> {
  s.version++;
  const stale = s.sources.filter((m, cell) => m.size > 0 && s.cachedAt[cell] === s.version - 1).length;
  s.vars.set('version', s.version).mark('version', 'active');
  showAll(s);
  yield s.v.frame(
    line,
    stale > 0
      ? `${what} The version is now ${s.version}, so every cached sum is out of date at once: ${stale} cached sum${stale === 1 ? '' : 's'} thrown away, whether this write affects ${stale === 1 ? 'it' : 'them'} or not.`
      : `${what} The version is now ${s.version}. No sum holds a fresh cache, so nothing is lost this time.`,
  );
}

function* evaluate(s: Sheet, cell: number): Generator<Frame, number, void> {
  const [r, c] = rc(s, cell);
  if (s.sources[cell].size === 0) return s.values[cell];
  s.stack.push(`evaluate(${nameOf(s, cell)})`);
  if (s.cachedAt[cell] === s.version) {
    s.grid.mark(r, c, 'found');
    yield s.v.frame(56, `${nameOf(s, cell)} was already summed in version ${s.version}: reuse ${s.cached[cell]}.`);
    s.stack.pop();
    return s.cached[cell];
  }
  s.grid.mark(r, c, 'active');
  yield s.v.frame(59, `${nameOf(s, cell)} = ${formula(s, cell)}, and its cache is stale, so add up its sources.`);
  let total = 0;
  for (const [src, count] of s.sources[cell]) total = (total + Math.imul(yield* evaluate(s, src), count)) | 0;
  s.cached[cell] = total;
  s.cachedAt[cell] = s.version;
  s.work.sums++;
  s.vars.set('sums worked out', s.work.sums);
  show(s, cell);
  s.grid.mark(r, c, 'found');
  s.sums.set(nameOf(s, cell), `${formula(s, cell)}  → ${total} @ v${s.version}`).mark(nameOf(s, cell), 'active');
  yield s.v.frame(63, `${nameOf(s, cell)} = ${total}. Cache it for version ${s.version}.`);
  s.stack.pop();
  return total;
}

function addRange(s: Sheet, cell: number, range: string) {
  const corners = range.split(':');
  const from = parse(s, corners[0]);
  const to = parse(s, corners[corners.length - 1]);
  for (let r = Math.floor(from / s.width); r <= Math.floor(to / s.width); r++) {
    for (let c = from % s.width; c <= to % s.width; c++) {
      const source = r * s.width + c;
      s.sources[cell].set(source, (s.sources[cell].get(source) ?? 0) + 1);
    }
  }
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
  const callsArr = v.array('calls', ops.map((_, i) => describe(i)));
  const rows = args[0][0] as number;
  const width = (args[0][1] as string).charCodeAt(0) - 64;
  const grid = v.grid(
    'sheet  (Σ ?: a sum whose cache is out of date)',
    Array.from({ length: rows }, () => new Array<number>(width).fill(0)),
    {
      rowLabels: Array.from({ length: rows }, (_, r) => String(r + 1)),
      colLabels: Array.from({ length: width }, (_, c) => String.fromCharCode(65 + c)),
    },
  );
  const sums = v.map('sums  (cell → sources → cached value @ version)');
  const vars = v.vars();
  const stack = v.stack('call stack');
  const size = rows * width;
  const s: Sheet = {
    v,
    width,
    values: new Array<number>(size).fill(0),
    sources: Array.from({ length: size }, () => new Map<number, number>()),
    cached: new Array<number>(size).fill(0),
    cachedAt: new Array<number>(size).fill(0),
    version: 1,
    grid,
    sums,
    stack,
    vars,
    work: { sums: 0 },
  };
  const out: (number | null)[] = [null];
  vars.set('version', 1).set('sums worked out', 0);

  callsArr.pointer('op', 0).keep(0, 'done');
  yield v.frame(14, `A ${rows} × ${width} sheet of zeros. Each sum will cache its value together with the version it was computed in.`);

  for (let i = 1; i < ops.length; i++) {
    callsArr.pointer('op', i).mark(i, 'active');
    const [row, column, extra] = args[i] as [number, string, Arg?];
    const cell = cellAt(s, row, column);
    const [r, c] = rc(s, cell);
    if (ops[i] === 'setValue') {
      s.sources[cell].clear();
      s.values[cell] = extra as number;
      sums.delete(nameOf(s, cell));
      show(s, cell);
      grid.mark(r, c, 'active');
      yield* bump(s, 23, `Store ${extra} in ${nameOf(s, cell)}.`);
      out.push(null);
    } else if (ops[i] === 'setSum') {
      s.sources[cell].clear();
      for (const range of extra as string[]) addRange(s, cell, range);
      sums.set(nameOf(s, cell), formula(s, cell)).mark(nameOf(s, cell), 'active');
      grid.mark(r, c, 'active');
      yield* bump(s, 36, `${nameOf(s, cell)} now adds ${formula(s, cell)}.`);
      const value = yield* evaluate(s, cell);
      vars.set('returns', value).mark('returns', 'found');
      out.push(value);
      yield v.frame(37, `setSum returns ${value}.`);
    } else {
      const value = yield* evaluate(s, cell);
      grid.mark(r, c, 'found');
      vars.set('returns', value).mark('returns', 'found');
      out.push(value);
      yield v.frame(27, `getValue returns ${value}.`);
    }
    callsArr.keep(i, 'done');
  }
  vars.mark('sums worked out', 'active');
  yield v.frame(
    null,
    `${s.work.sums} sums were worked out in total. Within one version each sum is computed at most once, but every write starts a new version and the work starts over.`,
  );
  return out;
};

export default trace;
