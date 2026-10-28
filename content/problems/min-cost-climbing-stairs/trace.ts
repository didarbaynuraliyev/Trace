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

const trace: TraceFn<{ cost: number[] }> = function* ({ cost }, v) {
  const n = cost.length;
  const fees = v.array('cost  (fee for leaving step i)', cost);
  const calls = n >= 3 && n <= TREE_LIMIT
    ? callTree(v, 'plain recursion  (node i asks for reach(i), edge = last move)', n, (i) => (i < 2 ? [] : [[i - 1, '1'], [i - 2, '2']]))
    : null;
  const resolve = (i: number) => {
    const ids = calls?.copies.get(i) ?? [];
    calls?.tree.keep(ids, 'done').mark(ids, 'active');
  };
  const reach = v.array(
    'reach[i]  (cheapest total to stand on step i, i = n is the top)',
    Array.from({ length: n + 1 }, () => null),
  );
  const vars = v.vars();
  let twoBelow = 0;
  let oneBelow = 0;

  reach.pointer('top', n);
  if (calls) {
    calls.tree.mark(calls.tree.root ?? '', 'active');
    yield v.frame(
      null,
      `Plain recursion: the cheapest way to the top, reach(${n}), depends on reach(${n - 1}) (last move 1) and reach(${n - 2}) (last move 2). Each of those depends on two more, down to the free steps 1 and 0.`,
    );
    calls.tree.keep(calls.repeats, 'bad').keep(calls.inside, 'muted');
    yield v.frame(
      null,
      `The same questions come back again and again: ${repeated(calls, 'reach')}. Red calls redo finished work, and the tree keeps growing exponentially. Price each step once instead, from the bottom up.`,
    );
  }

  reach.set(0, 0).mark(0, 'active');
  vars.set('twoBelow', twoBelow).mark('twoBelow', 'active');
  resolve(0);
  yield v.frame(3, 'reach[i] is the least you must pay to be standing on step i. Step 0 is a free starting point, so reach[0] = 0.');

  reach.set(1, 0).mark(1, 'active');
  vars.set('oneBelow', oneBelow).mark('oneBelow', 'active');
  resolve(1);
  yield v.frame(4, 'Step 1 is a free starting point too, so reach[1] = 0.');

  const labelAt = Math.min(3, n);
  for (let step = 2; step <= n; step++) {
    const viaOne = oneBelow + cost[step - 1];
    const viaTwo = twoBelow + cost[step - 2];
    const current = Math.min(viaOne, viaTwo);
    const oneMark = viaOne <= viaTwo ? 'found' : 'compare';
    const twoMark = viaTwo <= viaOne ? 'found' : 'compare';
    const where = step === n ? 'the top' : `step ${step}`;
    reach.pointer('step', step).set(step, current).mark(step, 'active').mark(step - 1, oneMark).mark(step - 2, twoMark);
    fees.mark(step - 1, oneMark).mark(step - 2, twoMark);
    vars
      .set('step', step)
      .set('via 1-step', viaOne)
      .set('via 2-step', viaTwo)
      .set('current', current)
      .mark('current', 'active');
    resolve(step);
    const choice = viaOne === viaTwo
      ? `Both routes cost ${current}.`
      : `The ${viaOne < viaTwo ? '1-step' : '2-step'} is cheaper, so reach[${step}] = ${current}.`;
    yield v.frame(
      6,
      `To stand on ${where} you last left step ${step - 1} (reach ${oneBelow} + fee ${cost[step - 1]} = ${viaOne}) or step ${step - 2} (reach ${twoBelow} + fee ${cost[step - 2]} = ${viaTwo}). ${choice}`,
      step === labelAt ? 'insight' : undefined,
    );

    twoBelow = oneBelow;
    oneBelow = current;
    reach.keep(step - 2, 'done');
    vars
      .set('twoBelow', twoBelow)
      .set('oneBelow', oneBelow)
      .mark('twoBelow', 'active')
      .mark('oneBelow', 'active');
    yield v.frame(
      8,
      step < n
        ? `Move up one step: twoBelow = ${twoBelow}, oneBelow = ${oneBelow}. reach[${step - 2}] is never read again.`
        : `Move up one step: oneBelow now holds reach[${n}], the cost of the top.`,
    );
  }

  reach.pointer('step', null).keep(n, 'found');
  vars.mark('oneBelow', 'found');
  yield v.frame(10, `The cheapest way to reach the top costs ${oneBelow}.`, 'aha');
  return oneBelow;
};

export default trace;
