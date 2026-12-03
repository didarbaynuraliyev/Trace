import type { Frame, GridHandle, MapHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

type Arg = number | string | string[];

interface Sheet {
  v: Viz;
  width: number;
  values: number[];
  sources: number[][];
  grid: GridHandle;
  sums: MapHandle;
  calls: SeqHandle;
  vars: VarsHandle;
  count: { total: number; thisCall: number };
  solvedThisCall: Set<number>;
}

const nameOf = (s: Sheet, cell: number) => `${String.fromCharCode(65 + (cell % s.width))}${Math.floor(cell / s.width) + 1}`;
const cellAt = (s: Sheet, row: number, column: string) => (row - 1) * s.width + (column.charCodeAt(0) - 65);
const parse = (s: Sheet, name: string) => cellAt(s, Number(name.slice(1)), name[0]);
const rc = (s: Sheet, cell: number): [number, number] => [Math.floor(cell / s.width), cell % s.width];

function show(s: Sheet, cell: number) {
  const [r, c] = rc(s, cell);
  s.grid.set(r, c, s.sources[cell].length > 0 ? 'Σ' : s.values[cell]);
}

function listText(s: Sheet, cell: number): string {
  const names = s.sources[cell].map((c) => nameOf(s, c));
  return names.length <= 8 ? names.join(' + ') : `${names.length} cells`;
}

function* evaluate(s: Sheet, cell: number): Generator<Frame, number, void> {
  const [r, c] = rc(s, cell);
  s.count.total++;
  s.count.thisCall++;
  s.vars.set('evaluate calls', s.count.total);
  s.calls.push(`evaluate(${nameOf(s, cell)})`);
  if (s.sources[cell].length === 0) {
    s.grid.mark(r, c, 'compare');
    yield s.v.frame(46, `${nameOf(s, cell)} is a plain number: ${s.values[cell]}.`);
    s.calls.pop();
    return s.values[cell];
  }
  const again = s.solvedThisCall.has(cell);
  s.grid.mark(r, c, again ? 'bad' : 'active');
  if (again) s.vars.mark('evaluate calls', 'bad');
  yield s.v.frame(
    49,
    again
      ? `${nameOf(s, cell)} again. It was summed a moment ago, but nothing was remembered, so its whole sum ${listText(s, cell)} is redone.`
      : `${nameOf(s, cell)} is a sum of ${listText(s, cell)}. Nothing is stored, so evaluate each part.`,
  );
  let total = 0;
  for (const source of s.sources[cell]) total = (total + (yield* evaluate(s, source))) | 0;
  s.solvedThisCall.add(cell);
  s.grid.mark(r, c, 'found');
  yield s.v.frame(52, `${nameOf(s, cell)} = ${total}. The result is returned and then forgotten.`);
  s.calls.pop();
  return total;
}

function addRange(s: Sheet, cell: number, range: string) {
  const corners = range.split(':');
  const from = parse(s, corners[0]);
  const to = parse(s, corners[corners.length - 1]);
  for (let r = Math.floor(from / s.width); r <= Math.floor(to / s.width); r++) {
    for (let c = from % s.width; c <= to % s.width; c++) s.sources[cell].push(r * s.width + c);
  }
}

function* evaluateCall(s: Sheet, cell: number): Generator<Frame, number, void> {
  s.count.thisCall = 0;
  s.solvedThisCall.clear();
  const value = yield* evaluate(s, cell);
  s.vars.set('returns', value).mark('returns', 'found');
  return value;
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
    'sheet  (Σ: a sum, worked out again on every read)',
    Array.from({ length: rows }, () => new Array<number>(width).fill(0)),
    {
      rowLabels: Array.from({ length: rows }, (_, r) => String(r + 1)),
      colLabels: Array.from({ length: width }, (_, c) => String.fromCharCode(65 + c)),
    },
  );
  const sums = v.map('sums  (cell → listed cells)');
  const vars = v.vars();
  const stack = v.stack('call stack');
  const size = rows * width;
  const s: Sheet = {
    v,
    width,
    values: new Array<number>(size).fill(0),
    sources: Array.from({ length: size }, () => []),
    grid,
    sums,
    calls: stack,
    vars,
    count: { total: 0, thisCall: 0 },
    solvedThisCall: new Set<number>(),
  };
  const out: (number | null)[] = [null];
  vars.set('evaluate calls', 0);

  callsArr.pointer('op', 0).keep(0, 'done');
  yield v.frame(9, `A ${rows} × ${width} sheet of zeros. Sums will be stored as lists of cells, and nothing else.`);

  for (let i = 1; i < ops.length; i++) {
    callsArr.pointer('op', i).mark(i, 'active');
    const [row, column, extra] = args[i] as [number, string, Arg?];
    const cell = cellAt(s, row, column);
    const [r, c] = rc(s, cell);
    if (ops[i] === 'setValue') {
      s.sources[cell] = [];
      s.values[cell] = extra as number;
      sums.delete(nameOf(s, cell));
      show(s, cell);
      grid.mark(r, c, 'active');
      out.push(null);
      yield v.frame(17, `Store ${extra} in ${nameOf(s, cell)}. Nothing else is touched: sums that read it will find out when they are read.`);
    } else if (ops[i] === 'setSum') {
      s.sources[cell] = [];
      for (const range of extra as string[]) addRange(s, cell, range);
      sums.set(nameOf(s, cell), listText(s, cell)).mark(nameOf(s, cell), 'active');
      show(s, cell);
      grid.mark(r, c, 'active');
      const repeats = new Set(s.sources[cell]).size < s.sources[cell].length;
      yield v.frame(
        28,
        `${nameOf(s, cell)} now lists ${listText(s, cell)}.${repeats ? ' A cell covered twice is simply listed twice.' : ''}`,
      );
      const value = yield* evaluateCall(s, cell);
      out.push(value);
      yield v.frame(30, `setSum returns ${value}, after ${s.count.thisCall} evaluate call${s.count.thisCall === 1 ? '' : 's'}.`);
    } else {
      const value = yield* evaluateCall(s, cell);
      out.push(value);
      yield v.frame(21, `getValue returns ${value}, after ${s.count.thisCall} evaluate call${s.count.thisCall === 1 ? '' : 's'}.`);
    }
    callsArr.keep(i, 'done');
  }
  vars.mark('evaluate calls', 'bad');
  yield v.frame(
    null,
    `${s.count.total} evaluate calls in total. Each shared cell is summed once per path that reaches it, so a chain where every cell lists the one before it twice doubles the work at every step.`,
  );
  return out;
};

export default trace;
