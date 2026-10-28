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

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const houses = v.array('nums  (money in house i)', nums);
  const calls = n >= 3 && n <= TREE_LIMIT
    ? callTree(v, 'plain recursion  (node i asks for best(i), houses 0..i)', n - 1, (i) => {
      const next: [number, string][] = [];
      if (i - 1 >= 0) next.push([i - 1, 'skip']);
      if (i - 2 >= 0) next.push([i - 2, 'rob']);
      return next;
    })
    : null;
  const resolve = (i: number) => {
    const ids = calls?.copies.get(i) ?? [];
    calls?.tree.keep(ids, 'done').mark(ids, 'active');
  };
  const best = v.array('best[i]  (most money from houses 0..i)', Array.from({ length: n }, () => null));
  const vars = v.vars();
  let twoBack = 0;
  let oneBack = 0;
  let labelled = false;

  if (calls) {
    calls.tree.mark(calls.tree.root ?? '', 'active');
    yield v.frame(
      null,
      `Plain recursion: best(${n - 1}) either skips house ${n - 1} and asks for best(${n - 2}), or robs it and asks for best(${n - 3}). Every answer asks two more questions, down to house 0.`,
    );
    calls.tree.keep(calls.repeats, 'bad').keep(calls.inside, 'muted');
    yield v.frame(
      null,
      `The same questions come back again and again: ${repeated(calls, 'best')}. Red calls redo finished work. Answer each best(i) once instead, from house 0 upward.`,
    );
  }

  vars.set('twoBack', twoBack).set('oneBack', oneBack);
  yield v.frame(
    4,
    'At every house the thief makes one choice: rob it, which rules out the house just before, or skip it. best[i] keeps the better of the two. Before any house the haul is 0.',
  );

  for (let i = 0; i < n; i++) {
    const rob = twoBack + nums[i];
    const skip = oneBack;
    const current = Math.max(skip, rob);
    houses.pointer('i', i).mark(i, 'active');
    best.pointer('i', i).mark(i, 'active');
    if (i >= 1) best.mark(i - 1, 'compare');
    if (i >= 2) best.mark(i - 2, 'compare');
    vars.set('rob it', rob).set('skip it', skip).mark('rob it', 'compare').mark('skip it', 'compare');
    const robWhy = i === 0
      ? `take its ${rob}, there is nothing before it`
      : i === 1
        ? `${nums[i]} + 0 = ${rob}, and house 0 must stay untouched`
        : `${nums[i]} + the best up to house ${i - 2} (${twoBack}) = ${rob}, and house ${i - 1} must stay untouched`;
    const skipWhy = i === 0 ? 'nothing is taken yet, 0' : `keep the best up to house ${i - 1}, ${skip}`;
    yield v.frame(6, `House ${i}. Rob it: ${robWhy}. Skip it: ${skipWhy}.`);

    best.set(i, current).mark(i, 'active');
    resolve(i);
    if (rob >= skip) {
      houses.mark(i, 'found');
      if (i >= 2) best.mark(i - 2, 'found');
      vars.mark('rob it', 'found');
    }
    if (skip >= rob) {
      if (i >= 1) best.mark(i - 1, 'found');
      vars.mark('skip it', 'found');
    }
    const decision = rob > skip
      ? `Robbing wins, ${rob} > ${skip}, so best[${i}] = ${rob}.`
      : rob < skip
        ? `Skipping wins, ${skip} > ${rob}: the haul up to house ${i - 1} is worth more than adding house ${i}, so best[${i}] = ${skip}.`
        : `Both choices give ${rob}, so best[${i}] = ${rob}.`;
    const label = !labelled && rob < skip ? 'insight' : undefined;
    if (label) labelled = true;

    twoBack = oneBack;
    oneBack = current;
    if (i >= 2) best.keep(i - 2, 'done');
    vars.set('twoBack', twoBack).set('oneBack', oneBack).set('current', current).mark('current', 'active');
    const slide = i + 1 < n ? ` Slide: twoBack = ${twoBack}, oneBack = ${oneBack}.` : '';
    yield v.frame(8, `${decision}${slide}`, label);
  }

  houses.pointer('i', null);
  best.pointer('i', null);
  if (n > 0) best.keep(n - 1, 'found');
  vars.mark('oneBack', 'found');
  yield v.frame(10, `oneBack = best[${n - 1}] = ${oneBack}: the most the thief can take from the whole street.`, 'aha');
  return oneBack;
};

export default trace;
