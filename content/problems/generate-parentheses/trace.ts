import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

interface Ctx {
  n: number;
  v: Viz;
  current: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
  list: ArrayHandle | null;
  results: string[];
  detailed: boolean;
  labelled: boolean;
}

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const detailed = n <= 4;
  const current = v.array('current', new Array<string | null>(2 * n).fill(null), { style: 'chars' });
  const vars = v.vars();
  const calls = v.stack('call stack');
  const list = n <= 5 ? v.array('result', []) : null;
  const ctx: Ctx = { n, v, current, vars, calls, list, results: [], detailed, labelled: false };

  vars.set('n', n).set('open', 0).set('close', 0).set('found', 0);
  yield v.frame(
    4,
    detailed
      ? `Fill ${2 * n} slots one character at a time. Two counts decide what may come next: open (how many '(' are used) and close (how many ')' are used).`
      : `Fill ${2 * n} slots one character at a time, allowing '(' while open < ${n} and ')' while close < open. For n = ${n} only the completed strings are shown.`,
  );

  yield* build('', 0, 0, ctx);

  current.pointer('next', null);
  vars.set('open', 0).set('close', 0);
  yield v.frame(5, `Done: ${ctx.results.length} balanced strings with ${n} pair${n === 1 ? '' : 's'}. Every branch that was explored ended in a valid answer.`, 'aha');
  return ctx.results;
};

function* build(cur: string, open: number, close: number, ctx: Ctx): Generator<Frame, void, void> {
  const { n, v, current, vars, calls } = ctx;
  calls.push(`build("${cur}", ${open}, ${close})`);
  const len = cur.length;
  const show = () => {
    calls.mark(calls.length - 1, 'active');
    vars.set('open', open).set('close', close);
    current.pointer('next', len < 2 * n ? len : null);
  };

  if (len === 2 * n) {
    ctx.results.push(cur);
    ctx.list?.push(cur).mark(ctx.results.length - 1, 'found');
    show();
    vars.set('found', ctx.results.length).mark('found', 'found');
    current.mark(Array.from({ length: len }, (_, k) => k), 'found');
    yield v.frame(10, `"${cur}" has all ${2 * n} characters. Both rules held at every step, so it is balanced: record it.`);
    calls.pop();
    return;
  }

  if (open < n) {
    current.set(len, '(');
    if (ctx.detailed) {
      show();
      current.mark(len, 'active');
      yield v.frame(14, `open = ${open} < ${n}: an opener is still available, so try '(' in slot ${len}.`);
    }
    yield* build(cur + '(', open + 1, close, ctx);
    current.set(len, null);
    if (ctx.detailed) {
      show();
      yield v.frame(16, `Back in build("${cur}"). Remove the '(' so slot ${len} is free for the other choice.`);
    }
  } else if (ctx.detailed) {
    show();
    current.set(len, '(').mark(len, 'bad');
    yield v.frame(13, `open = ${n}: all ${n} openers are used, so '(' is not allowed in slot ${len}.`);
    current.set(len, null);
  }

  if (close < open) {
    current.set(len, ')');
    if (ctx.detailed) {
      show();
      current.mark(len, 'active');
      yield v.frame(19, `close = ${close} < open = ${open}: there is an unmatched '(', so ')' may close it.`);
    }
    yield* build(cur + ')', open, close + 1, ctx);
    current.set(len, null);
    if (ctx.detailed) {
      show();
      yield v.frame(21, `Back in build("${cur}"). Remove the ')'. Slot ${len} has no choices left, so return to the caller.`);
    }
  } else if (ctx.detailed) {
    show();
    current.set(len, ')').mark(len, 'bad');
    const insight = !ctx.labelled && len > 0;
    ctx.labelled ||= insight;
    yield v.frame(
      18,
      close === 0
        ? `close = open = 0: nothing has been opened, so a ')' here could never be matched. Skip it.`
        : `close = open = ${open}: every '(' in "${cur}" is already matched, so a ')' here would close nothing. Prune this branch.`,
      insight ? 'insight' : undefined,
    );
    current.set(len, null);
  }

  calls.pop();
}

export default trace;
