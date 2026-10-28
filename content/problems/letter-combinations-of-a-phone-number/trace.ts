import type { ArrayHandle, Frame, MapHandle, SeqHandle, SetHandle, TraceFn, TreeHandle, Viz } from '@viz';

const LIMIT = 1500;
const KEYS = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];

interface Ctx {
  v: Viz;
  digits: string;
  chars: ArrayHandle;
  keypad: MapHandle;
  path: ArrayHandle;
  tree: TreeHandle | null;
  found: SetHandle;
  calls: SeqHandle;
  current: string[];
  result: string[];
  frames: number;
  labelled: boolean;
}

function* show(ctx: Ctx, line: number, note: string, label?: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note, label);
}

const trace: TraceFn<{ digits: string }> = function* ({ digits }, v) {
  const ctx: Ctx = {
    v,
    digits,
    chars: v.array('digits', digits.split(''), { style: 'chars' }),
    keypad: v.map('keypad  (digit → letters)'),
    path: v.array('path', [], { style: 'chars' }),
    tree: digits.length > 0 && digits.length <= 2 ? v.tree('decision tree', [], { mode: 'nary' }) : null,
    found: v.set('result'),
    calls: v.stack('call stack'),
    current: [],
    result: [],
    frames: 0,
    labelled: false,
  };
  for (const d of digits) if (!ctx.keypad.has(d)) ctx.keypad.set(d, KEYS[Number(d)]);
  yield* show(ctx, 5, 'Start with an empty list of answers.');
  if (!digits.length) {
    yield v.frame(7, 'There are no digits, so there is nothing to type. Return the empty list.');
    return ctx.result;
  }
  const counts = digits.split('').map((d) => KEYS[Number(d)].length);
  const total = counts.reduce((a, b) => a * b, 1);
  yield* show(
    ctx,
    9,
    `Pick one letter per digit, left to right. The choices multiply: ${counts.join(' · ')} = ${total} strings.`,
  );
  const root = ctx.tree ? ctx.tree.add('·') : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  yield* backtrack(ctx, 0, root);
  ctx.chars.pointer('index', null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  yield v.frame(10, `${skipped}All ${ctx.result.length} strings are recorded.`);
  return ctx.result;
};

function* backtrack(ctx: Ctx, index: number, node: string | null): Generator<Frame, void, void> {
  const { digits, chars, keypad, path, tree, calls, current } = ctx;
  calls.push(`backtrack(${index}, "${current.join('')}")`);
  if (index === digits.length) {
    const word = current.join('');
    ctx.result.push(word);
    ctx.found.add(word).mark(word, 'found');
    chars.pointer('index', null);
    if (tree && node) tree.keep(node, 'found');
    yield* show(ctx, 15, `Every digit has a letter, so "${word}" is complete. Add it to the answer.`);
    calls.pop();
    return;
  }

  const d = digits[index];
  const letters = KEYS[Number(d)];
  for (let k = 0; k < letters.length; k++) {
    const letter = letters[k];
    current.push(letter);
    path.push(letter);
    chars.pointer('index', index).mark(index, 'active');
    keypad.mark(d, 'active');
    path.mark(index, 'active');
    const child = tree && node ? tree.addChild(node, letter) : null;
    if (tree && child) tree.mark(child, 'active');
    const which = k === 0 ? `its first letter, '${letter}'` : `the next letter, '${letter}'`;
    yield* show(ctx, 19, `Digit ${d} offers "${letters}". Position ${index} takes ${which}: path = "${current.join('')}".`);
    yield* backtrack(ctx, index + 1, child);

    current.pop();
    path.pop();
    chars.pointer('index', index).mark(index, 'active');
    keypad.mark(d, 'active');
    if (tree && node) tree.mark(node, 'active');
    const last = k === letters.length - 1;
    const label = !ctx.labelled && index === 0 && !last && digits.length > 1 ? 'insight' : undefined;
    if (label) ctx.labelled = true;
    const prefix = current.join('') + letter;
    const head = index === digits.length - 1
      ? `Back from "${prefix}".`
      : `Every string that starts with "${prefix}" is recorded.`;
    const next = last
      ? `Remove '${letter}'. It was the last letter of ${d}, so this call returns.`
      : `Remove '${letter}' so position ${index} can take '${letters[k + 1]}'.`;
    yield* show(ctx, 21, `${head} ${next}`, label);
  }
  calls.pop();
}

export default trace;
