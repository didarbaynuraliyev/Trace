import type { TraceFn, TreeHandle, Viz } from '@viz';

const TREE_LIMIT = 5;

interface Calls {
  tree: TreeHandle;
  copies: Map<number, string[]>;
  repeats: string[];
  inside: string[];
}

function callTree(v: Viz, label: string, top: number, children: (i: number) => [number, string][]): Calls {
  const tree = v.tree(label, [], { mode: 'nary' });
  const calls: Calls = { tree, copies: new Map(), repeats: [], inside: [] };
  const grow = (id: string, i: number, underRepeat: boolean) => {
    const seen = calls.copies.has(i);
    calls.copies.set(i, [...(calls.copies.get(i) ?? []), id]);
    if (underRepeat) calls.inside.push(id);
    else if (seen) calls.repeats.push(id);
    for (const [child, edge] of children(i)) grow(tree.addChild(id, child, edge), child, underRepeat || seen);
  };
  const root = tree.add(top);
  tree.setRoot(root);
  grow(root, top, false);
  return calls;
}

function repeated(calls: Calls, name: string): string {
  const parts = [...calls.copies.entries()]
    .filter(([, ids]) => ids.length > 1)
    .sort((a, b) => b[0] - a[0])
    .map(([i, ids], k) => `${name}(${i}) ${k === 0 ? 'is asked ' : ''}${ids.length} times`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts.join('');
}

const count = (k: number) => `${k} ${k === 1 ? 'way' : 'ways'}`;

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const stairs = v.array(
    'staircase  (step i is i high, step 0 is the ground)',
    Array.from({ length: n + 1 }, (_, i) => i),
    { style: 'bars' },
  );
  const calls = n >= 3 && n <= TREE_LIMIT
    ? callTree(v, 'plain recursion  (node i asks for ways(i), edge = last move)', n, (i) => (i < 2 ? [] : [[i - 1, '1'], [i - 2, '2']]))
    : null;
  const resolve = (i: number) => {
    const ids = calls?.copies.get(i) ?? [];
    calls?.tree.keep(ids, 'done').mark(ids, 'active');
  };
  const table = v.array(
    'ways[i]  (move sequences that end on step i)',
    Array.from({ length: n + 1 }, () => null),
  );
  const vars = v.vars();
  let twoBelow = 1;
  let oneBelow = 1;

  stairs.pointer('top', n);
  if (calls) {
    calls.tree.mark(calls.tree.root ?? '', 'active');
    yield v.frame(
      null,
      `Think about the last move. Plain recursion: ways(${n}) asks for ways(${n - 1}) (last move 1) and ways(${n - 2}) (last move 2), and each of those asks again, down to steps 1 and 0.`,
    );
    calls.tree.keep(calls.repeats, 'bad').keep(calls.inside, 'muted');
    yield v.frame(
      null,
      `The same questions come back again and again: ${repeated(calls, 'ways')}. Red calls redo finished work, and the tree grows about 1.6× with every extra step. Answer each question once instead, from the bottom up.`,
    );
  }

  stairs.mark(0, 'active');
  table.set(0, 1).mark(0, 'active');
  vars.set('twoBelow', twoBelow).mark('twoBelow', 'active');
  resolve(0);
  yield v.frame(
    3,
    calls
      ? 'Step 0 is the ground: there is exactly one way to stand there, by making no moves at all.'
      : 'Think about the last move instead of whole sequences. Start with the ground, step 0: there is exactly one way to stand there, by making no moves at all.',
  );

  stairs.mark(1, 'active');
  table.set(1, 1).mark(1, 'active');
  vars.set('oneBelow', oneBelow).mark('oneBelow', 'active');
  resolve(1);
  yield v.frame(4, 'Step 1 has only one way in: a single 1-step from the ground.');

  for (let step = 2; step <= n; step++) {
    const current = oneBelow + twoBelow;
    stairs.pointer('step', step).mark(step, 'active').mark(step - 1, 'compare').mark(step - 2, 'compare');
    table.pointer('step', step).set(step, current).mark(step, 'active').mark(step - 1, 'compare').mark(step - 2, 'compare');
    vars.set('step', step).set('current', current).mark('current', 'active');
    resolve(step);
    yield v.frame(
      6,
      `The last move onto step ${step} is either a 1-step from step ${step - 1} (${count(oneBelow)} to get there) or a 2-step from step ${step - 2} (${count(twoBelow)}). No sequence ends both ways, so add them: ${oneBelow} + ${twoBelow} = ${current}.`,
      step === 3 ? 'insight' : undefined,
    );

    twoBelow = oneBelow;
    oneBelow = current;
    table.keep(step - 2, 'done');
    vars.set('twoBelow', twoBelow).set('oneBelow', oneBelow).mark('twoBelow', 'active').mark('oneBelow', 'active');
    yield v.frame(
      8,
      step < n
        ? `Move up one step: twoBelow = ${twoBelow} and oneBelow = ${oneBelow}. ways[${step - 2}] will never be read again, so two variables are enough.`
        : `Move up one step: oneBelow now holds ways[${n}] = ${oneBelow}. Only the last two counts were ever needed.`,
    );
  }

  stairs.pointer('step', null).keep(n, 'found');
  table.pointer('step', null).keep(n, 'found');
  vars.mark('oneBelow', 'found');
  yield v.frame(
    10,
    n === 1
      ? 'The loop never runs: the only way up a single step is one 1-step, so the answer is 1.'
      : `${count(oneBelow)} lead to step ${n}: each count was built from the two counts just below it.`,
    'aha',
  );
  return oneBelow;
};

export default trace;
