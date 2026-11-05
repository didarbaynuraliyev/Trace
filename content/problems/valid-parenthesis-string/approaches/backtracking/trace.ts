import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

interface State {
  ok: boolean;
  size: number;
}

interface Table {
  n: number;
  ok: Uint8Array[];
  size: Float64Array[];
}

function precompute(s: string): Table {
  const n = s.length;
  const ok: Uint8Array[] = [];
  const size: Float64Array[] = [];
  for (let i = 0; i <= n; i++) {
    ok.push(new Uint8Array(i + 1));
    size.push(new Float64Array(i + 1));
  }
  for (let open = 0; open <= n; open++) {
    ok[n][open] = open === 0 ? 1 : 0;
    size[n][open] = 1;
  }
  const table: Table = { n, ok, size };
  for (let i = n - 1; i >= 0; i--) {
    const c = s[i];
    const moves = c === '(' ? [1] : c === ')' ? [-1] : [1, 0, -1];
    for (let open = 0; open <= i; open++) {
      let calls = 1;
      let found = false;
      for (const d of moves) {
        const child = lookup(table, i + 1, open + d);
        calls += child.size;
        if (child.ok) {
          found = true;
          break;
        }
      }
      ok[i][open] = found ? 1 : 0;
      size[i][open] = calls;
    }
  }
  return table;
}

function lookup(table: Table, i: number, open: number): State {
  if (open < 0) return { ok: false, size: 1 };
  return { ok: table.ok[i][open] === 1, size: table.size[i][open] };
}

interface Ctx {
  v: Viz;
  s: string;
  chars: ArrayHandle;
  reading: ArrayHandle;
  vars: VarsHandle;
  stack: SeqHandle;
  table: Table;
  failed: Set<string>;
  total: { calls: number; repeated: number };
  budget: { left: number };
}

const name = (i: number, open: number) => `canBalance(${i}, ${open})`;
const READ = { '(': '(', '': '·', ')': ')' } as const;

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function* canBalance(ctx: Ctx, i: number, open: number, from: number): Generator<Frame, boolean, void> {
  const { v, s, chars, reading, vars, stack, total } = ctx;
  const n = s.length;
  if (stack.length >= DEPTH_LIMIT) ctx.budget.left = -1;
  if (ctx.budget.left <= 0) {
    const quiet = lookup(ctx.table, i, open);
    total.calls += quiet.size;
    return quiet.ok;
  }

  const key = `${i},${open}`;
  if (ctx.failed.has(key)) {
    const size = lookup(ctx.table, i, open).size;
    total.calls += size;
    total.repeated += size;
    vars.set('calls', big(total.calls)).set('repeated calls', big(total.repeated));
    if (live(ctx)) {
      vars.mark('repeated calls', 'bad');
      chars.pointer('i', i < n ? i : null);
      if (i < n) chars.mark(i, 'bad');
      yield v.frame(
        from,
        size === 1
          ? `${name(i, open)} again. It failed before and fails again at once: one more wasted call.`
          : `${name(i, open)} again. An earlier path already proved it fails, but backtracking keeps no notes, so its whole subtree of ${big(size)} calls runs again.`,
      );
    }
    return false;
  }

  total.calls++;
  stack.push(name(i, open));
  vars.set('calls', big(total.calls)).set('open', open);
  const fail = () => {
    ctx.failed.add(key);
    stack.pop();
    return false;
  };

  if (open < 0) {
    if (live(ctx)) {
      chars.pointer('i', i < n ? i : null).mark(i - 1, 'bad');
      stack.mark(stack.length - 1, 'bad');
      vars.mark('open', 'bad');
      const what = s[i - 1] === '*' ? `star at ${i - 1}, read as ')',` : `')' at ${i - 1}`;
      yield v.frame(8, `${name(i, open)}: the ${what} had nothing to close. No later character can undo that, so this path is dead. Return false.`);
    }
    return fail();
  }

  if (i === n) {
    const good = open === 0;
    if (live(ctx)) {
      chars.pointer('i', null);
      stack.mark(stack.length - 1, good ? 'found' : 'bad');
      vars.mark('open', good ? 'found' : 'bad');
      yield v.frame(
        11,
        good
          ? `${name(i, open)}: the whole string is read and every bracket is closed. Return true.`
          : `${name(i, open)}: the whole string is read, but ${open} bracket${open === 1 ? ' is' : 's are'} still open. Return false.`,
      );
    }
    if (good) {
      stack.pop();
      return true;
    }
    return fail();
  }

  const c = s[i];
  if (c === '(' || c === ')') {
    const d = c === '(' ? 1 : -1;
    const line = c === '(' ? 15 : 18;
    reading.set(i, c);
    if (live(ctx)) {
      chars.pointer('i', i).mark(i, 'active');
      reading.mark(i, 'active');
      yield v.frame(
        line,
        c === '('
          ? `${name(i, open)}: s[${i}] = '(' has one reading. It opens a bracket, so ask ${name(i + 1, open + 1)}.`
          : `${name(i, open)}: s[${i}] = ')' has one reading. It closes a bracket, so ask ${name(i + 1, open - 1)}.`,
      );
    }
    const result = yield* canBalance(ctx, i + 1, open + d, line);
    if (result) {
      stack.pop();
      return true;
    }
    reading.set(i, null);
    return fail();
  }

  const options: { d: number; as: '(' | '' | ')'; line: number }[] = [
    { d: 1, as: '(', line: 20 },
    { d: 0, as: '', line: 21 },
    { d: -1, as: ')', line: 22 },
  ];
  for (let k = 0; k < options.length; k++) {
    const { d, as, line } = options[k];
    reading.set(i, READ[as]);
    if (live(ctx)) {
      chars.pointer('i', i).mark(i, 'active');
      reading.mark(i, 'active');
      vars.set('open', open);
      const call = name(i + 1, open + d);
      const what = as === '' ? 'nothing' : `'${as}'`;
      yield v.frame(
        line,
        k === 0
          ? `${name(i, open)}: s[${i}] = '*' has three readings. Try '(' first: ask ${call}.`
          : `Back in ${name(i, open)}: reading the star as ${k === 1 ? "'('" : 'nothing'} failed. Try it as ${what}: ask ${call}.`,
      );
    }
    const result = yield* canBalance(ctx, i + 1, open + d, line);
    if (result) {
      if (live(ctx)) {
        chars.pointer('i', i).mark(i, 'found');
        reading.mark(i, 'found');
        vars.set('open', open);
        yield v.frame(line, `The star at ${i} read as ${as === '' ? 'nothing' : `'${as}'`} works, so || stops: ${name(i, open)} returns true without trying the other readings.`);
      }
      stack.pop();
      return true;
    }
  }

  if (live(ctx)) {
    chars.pointer('i', i).mark(i, 'bad');
    stack.mark(stack.length - 1, 'bad');
    yield v.frame(22, `All three readings of the star at ${i} failed, so ${name(i, open)} returns false.`);
  }
  reading.set(i, null);
  return fail();
}

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const reading = v.array('how this path reads each character  (· = star read as nothing)', new Array<null>(n).fill(null));
  const vars = v.vars();
  const stack = v.stack('call stack');
  const ctx: Ctx = {
    v,
    s,
    chars,
    reading,
    vars,
    stack,
    table: precompute(s),
    failed: new Set(),
    total: { calls: 0, repeated: 0 },
    budget: { left: FRAME_BUDGET },
  };
  vars.set('calls', 0).set('repeated calls', 0);
  yield v.frame(
    3,
    "Try every reading of every star, in the order '(', nothing, ')'. canBalance(i, open) asks: with open brackets still waiting to be closed, can s[i..] still close them all?",
  );

  const answer = yield* canBalance(ctx, 0, 0, 3);
  const skipped = ctx.budget.left < 0;
  chars.pointer('i', null);
  if (!answer || skipped) for (let k = 0; k < n; k++) reading.set(k, null);
  else reading.keep(Array.from({ length: n }, (_, k) => k), 'found');
  vars.set('calls', big(ctx.total.calls)).set('repeated calls', big(ctx.total.repeated)).mark('calls', 'active');
  yield v.frame(
    3,
    `${skipped ? 'The animation skipped the later calls, but the counters are exact. ' : ''}${answer && !skipped ? `The answer is true: the reading row shows a choice of stars that balances. That took` : `The answer is ${answer}, after`} ${big(ctx.total.calls)} call${ctx.total.calls === 1 ? '' : 's'}. Every star can triple the number of paths, and a string that can't be balanced must try them all: 98 stars followed by "((" take about 2.0·10⁴⁶ calls, where the range of open counts needs one step per character.`,
  );
  return answer;
};

export default trace;
