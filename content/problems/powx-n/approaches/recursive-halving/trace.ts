import type { Frame, MapHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const fmt = (value: number) => (Number.isInteger(value) && Math.abs(value) < 1e15 ? String(value) : String(Number(value.toPrecision(10))));
const factor = (value: number) => (value < 0 ? `(${fmt(value)})` : fmt(value));

interface Ctx {
  v: Viz;
  calls: SeqHandle;
  solved: MapHandle;
  vars: VarsHandle;
  state: { multiplications: number; depth: number; labelled: boolean };
}

const trace: TraceFn<{ x: number; n: number }> = function* ({ x, n }, v) {
  let exponent = n;
  const vars = v.vars();
  const calls = v.stack('call stack');
  const solved = v.map('solved  (exponent → xᵉ)');
  const ctx: Ctx = { v, calls, solved, vars, state: { multiplications: 0, depth: 0, labelled: false } };
  vars.set('x', fmt(x)).set('n', n).set('exponent', exponent).set('multiplications', 0);
  yield v.frame(
    3,
    n < 0
      ? `n = ${n} is negative. Copy it into a long first, because flipping the sign of -2³¹ does not fit in an int.`
      : n === 0
        ? 'Copy n = 0 into a long exponent. x⁰ = 1, so the recursion stops right away.'
        : `Copy n = ${n} into a long exponent. The plan: x^${n} is the square of x^${Math.floor(n / 2)}${n % 2 === 0 ? '' : ', times one more x'}.`,
  );

  if (exponent < 0) {
    x = 1 / x;
    exponent = -exponent;
    vars.set('x', fmt(x)).set('exponent', exponent).mark('x', 'active').mark('exponent', 'active');
    yield v.frame(6, `x^${n} = (1/x)^${-n}, so replace x by 1/x = ${fmt(x)} and make the exponent positive: ${exponent}`);
  }

  const chain: number[] = [];
  for (let e = exponent; ; e = Math.floor(e / 2)) {
    chain.push(e);
    if (e === 0) break;
  }
  yield v.frame(
    8,
    chain.length <= 12
      ? `Ask power(x, ${exponent}). Each call halves the exponent, so only ${chain.length} calls are needed: ${chain.join(' → ')}.`
      : `Ask power(x, ${exponent}). Each call halves the exponent, so only ${chain.length} calls are needed.`,
  );
  const result = yield* power(x, exponent, ctx);

  vars.set('result', fmt(result)).mark('result', 'found').mark('multiplications', 'active');
  yield v.frame(
    8,
    `x^${n} = ${fmt(result)} after ${ctx.state.multiplications} multiplication${ctx.state.multiplications === 1 ? '' : 's'}, with at most ${ctx.state.depth} calls on the stack at once.`,
  );
  return result;
};

function* power(x: number, exponent: number, c: Ctx): Generator<Frame, number, void> {
  const { v, calls, solved, vars, state } = c;
  calls.push(`power(x, ${exponent})`);
  state.depth = Math.max(state.depth, calls.length);
  calls.mark(calls.length - 1, 'active');
  vars.set('exponent', exponent).mark('exponent', 'active');

  if (exponent === 0) {
    solved.set(0, 1).mark(0, 'found');
    yield v.frame(13, 'Exponent 0 is the base case: x⁰ = 1, no multiplication needed. Now the calls unwind.');
    calls.pop();
    return 1;
  }

  const halfExponent = Math.floor(exponent / 2);
  yield v.frame(15, `To get x^${exponent}, first get x^${halfExponent}, half the exponent (rounded down).`);
  const half = yield* power(x, halfExponent, c);

  calls.mark(calls.length - 1, 'active');
  vars.set('exponent', exponent).set('half', fmt(half)).mark('half', 'compare');
  solved.mark(halfExponent, 'compare');
  let result: number;
  if (exponent % 2 === 0) {
    result = half * half;
    state.multiplications += 1;
    solved.set(exponent, fmt(result)).mark(exponent, 'found');
    vars.set('multiplications', state.multiplications).mark('multiplications', 'active');
    const insight: boolean = !state.labelled && exponent >= 2;
    state.labelled ||= insight;
    yield v.frame(
      17,
      `${exponent} is even, so x^${exponent} = x^${halfExponent} · x^${halfExponent} = ${factor(half)}² = ${fmt(result)}. One multiplication doubles the exponent.`,
      insight ? 'insight' : undefined,
    );
  } else {
    result = half * half * x;
    state.multiplications += 2;
    solved.set(exponent, fmt(result)).mark(exponent, 'found');
    vars.set('multiplications', state.multiplications).mark('multiplications', 'active');
    const insight: boolean = !state.labelled && exponent >= 2;
    state.labelled ||= insight;
    yield v.frame(
      19,
      halfExponent === 0
        ? `${exponent} is odd, so square x⁰ and multiply in one extra x: 1 · 1 · ${factor(x)} = ${fmt(result)}`
        : `${exponent} is odd, so x^${exponent} = x^${halfExponent} · x^${halfExponent} · x = ${factor(half)}² · ${factor(x)} = ${fmt(result)}. The extra x covers the 1 lost when halving rounded down.`,
      insight ? 'insight' : undefined,
    );
  }
  calls.pop();
  return result;
}

export default trace;
