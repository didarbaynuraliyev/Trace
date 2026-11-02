import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const OPS = ['+', '-', '*', '/'];
const OP_LINE: Record<string, number> = { '+': 15, '-': 16, '*': 17, '/': 18 };

function apply(op: string, left: number, right: number): number {
  if (op === '+') return (left + right) | 0;
  if (op === '-') return (left - right) | 0;
  if (op === '*') return Math.imul(left, right);
  return (left / right) | 0;
}

interface Ctx {
  tokens: string[];
  index: number;
  v: Viz;
  tape: ArrayHandle;
  vars: VarsHandle;
  calls: SeqHandle;
}

function* evalAt(ctx: Ctx): Generator<Frame, number, void> {
  const { tokens, v, tape, vars, calls } = ctx;
  const pos = ctx.index--;
  const token = tokens[pos];
  calls.push(`eval() @ ${pos} ("${token}")`).mark(calls.length - 1, 'active');
  tape.pointer('index', ctx.index >= 0 ? ctx.index : null).mark(pos, 'active');
  vars.set('index', ctx.index);

  if (OPS.includes(token)) {
    yield v.frame(11, `Token "${token}" at ${pos} is an operator: evaluate its right operand subtree first, then its left.`);
    const right = yield* evalAt(ctx);
    calls.mark(calls.length - 1, 'active');
    vars.set('right', right).mark('right', 'compare');
    yield v.frame(12, `Back at "${token}" (pos ${pos}): right = ${right}. Now evaluate its left operand.`);

    const left = yield* evalAt(ctx);
    const res = apply(token, left, right) || 0;
    calls.mark(calls.length - 1, 'found');
    tape.keep(pos, 'done').mark(pos, 'found');
    vars.set('left', left).set('result', res).mark('result', 'found');
    yield v.frame(OP_LINE[token], `At pos ${pos}: ${left} ${token} ${right} = ${res}.`);
    calls.pop();
    return res;
  }

  const val = Number(token) | 0;
  tape.keep(pos, 'done').mark(pos, 'found');
  yield v.frame(21, `Token "${token}" at ${pos} is a number → return ${val}.`);
  calls.pop();
  return val || 0;
}

const trace: TraceFn<{ tokens: string[] }> = function* ({ tokens }, v) {
  const tape = v.array('tokens', tokens);
  const vars = v.vars();
  const calls = v.stack('call stack  (post-order tree read backwards)');
  const ctx: Ctx = { tokens, index: tokens.length - 1, v, tape, vars, calls };

  tape.pointer('index', ctx.index);
  vars.set('index', ctx.index);
  yield v.frame(5, 'Start index at the last token—the root of the postfix expression tree—and recurse backwards.');

  const ans = yield* evalAt(ctx);
  tape.pointer('index', null);
  vars.set('result', ans).mark('result', 'found');
  yield v.frame(6, `Finished recursive evaluation: ${ans}.`, 'aha');
  return ans;
};

export default trace;
