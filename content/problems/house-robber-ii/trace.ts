import type { ArrayHandle, Frame, GraphHandle, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

interface Ctx {
  v: Viz;
  nums: number[];
  ring: GraphHandle | null;
  houses: ArrayHandle;
  table: GridHandle;
  vars: VarsHandle;
  calls: SeqHandle;
}

const RING_LIMIT = 16;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const ring = n <= RING_LIMIT ? v.graph('houses in a circle  (label = money)') : null;
  if (ring) {
    for (let i = 0; i < n; i++) ring.node(i, nums[i]).badge(i, `#${i}`);
    if (n === 2) ring.edge(0, 1);
    if (n > 2) for (let i = 0; i < n; i++) ring.edge(i, (i + 1) % n);
  }
  const houses = v.array('nums', nums);
  const table = v.grid(
    'best haul up to house i, one row per straight street',
    [Array.from({ length: n }, () => ''), Array.from({ length: n }, () => '')],
    { rowLabels: [`without ${n - 1}`, 'without 0'], colLabels: nums.map((_, i) => String(i)) },
  );
  const vars = v.vars();
  const calls = v.stack('call stack');
  const ctx: Ctx = { v, nums, ring, houses, table, vars, calls };
  calls.push('rob(nums)');
  yield v.frame(
    3,
    n === 1
      ? 'There is only one house on the circle.'
      : `The houses stand in a circle: each touches the house before and after it, and house ${n - 1} also touches house 0.`,
  );

  if (n === 1) {
    houses.keep(0, 'found');
    if (ring) ring.keep(0, 'found');
    yield v.frame(4, `A single house has no neighbours at all, so take its ${nums[0]}.`, 'aha');
    return nums[0];
  }

  houses.mark(0, 'compare').mark(n - 1, 'compare');
  if (ring) ring.mark(0, 'compare').mark(n - 1, 'compare').markEdge(n - 1, 0, 'bad');
  yield v.frame(
    6,
    `Houses 0 and ${n - 1} touch each other, so no plan robs both of them. Every valid plan leaves out house ${n - 1} or house 0, so solve two straight streets and keep the better one.`,
  );

  const first = yield* robLine(ctx, 0, 0, n - 2, n - 1);
  vars.set(`without ${n - 1}`, first).mark(`without ${n - 1}`, 'found');
  const second = yield* robLine(ctx, 1, 1, n - 1, 0);
  vars.set('without 0', second).mark('without 0', 'found');

  const answer = Math.max(first, second);
  if (first >= second) table.keep(0, n - 2, 'found');
  if (second >= first) table.keep(1, n - 1, 'found');
  const which = first === second
    ? `Both streets give ${answer}`
    : first > second
      ? `Leaving out house ${n - 1} is better: ${first} > ${second}`
      : `Leaving out house 0 is better: ${second} > ${first}`;
  yield v.frame(6, `${which}. The answer is ${answer}.`, 'aha');
  return answer;
};

function* robLine(ctx: Ctx, row: number, from: number, to: number, left: number): Generator<Frame, number, void> {
  const { v, nums, ring, houses, table, vars, calls } = ctx;
  const n = nums.length;
  calls.push(`robLine(${from}, ${to})`);
  for (let k = 0; k < n; k++) houses.keep(k, null);
  houses.keep(left, 'muted').range(from, to);
  table.set(row, left, '—').keep(row, left, 'muted');
  if (ring) {
    for (let k = 0; k < n; k++) ring.keep(k, null);
    if (n > 2) for (let k = 0; k < n; k++) ring.keepEdge(k, (k + 1) % n, null);
    ring.keep(left, 'muted').keepEdge(left, (left + 1) % n, 'muted').keepEdge((left + n - 1) % n, left, 'muted');
  }
  let twoBack = 0;
  let oneBack = 0;
  vars.set('from', from).set('to', to).set('twoBack', twoBack).set('oneBack', oneBack);
  yield v.frame(
    11,
    row === 0
      ? `Leave out house ${n - 1}: the circle opens into a straight street, houses ${from}..${to}, where the usual rob-or-skip rule works.`
      : `Now leave out house 0 instead: houses ${from}..${to} form the second straight street. Start again from 0.`,
    row === 0 ? 'insight' : undefined,
  );

  for (let i = from; i <= to; i++) {
    const rob = twoBack + nums[i];
    const skip = oneBack;
    const current = Math.max(skip, rob);
    houses.pointer('i', i).mark(i, 'active');
    if (ring) ring.pointer('i', i).mark(i, 'active');
    table.pointer('i', row, i).mark(row, i, 'active');
    if (i - 1 >= from) table.mark(row, i - 1, 'compare');
    if (i - 2 >= from) table.mark(row, i - 2, 'compare');
    vars.set('rob it', rob).set('skip it', skip).mark('rob it', 'compare').mark('skip it', 'compare');
    const robWhy = i - 1 < from
      ? `take its ${rob}, it is the first house of this street`
      : i - 2 < from
        ? `${nums[i]} + 0 = ${rob}, and house ${i - 1} must stay untouched`
        : `${nums[i]} + the best up to house ${i - 2} (${twoBack}) = ${rob}, and house ${i - 1} must stay untouched`;
    const skipWhy = i - 1 < from ? 'nothing is taken yet, 0' : `keep the best up to house ${i - 1}, ${skip}`;
    yield v.frame(13, `House ${i}. Rob it: ${robWhy}. Skip it: ${skipWhy}.`);

    table.set(row, i, current).mark(row, i, 'active');
    if (rob >= skip) {
      houses.mark(i, 'found');
      if (ring) ring.mark(i, 'found');
      if (i - 2 >= from) table.mark(row, i - 2, 'found');
    }
    if (skip >= rob && i - 1 >= from) table.mark(row, i - 1, 'found');
    const decision = rob > skip
      ? `Robbing wins, ${rob} > ${skip}.`
      : rob < skip
        ? `Skipping wins, ${skip} > ${rob}.`
        : `Both choices give ${rob}.`;
    twoBack = oneBack;
    oneBack = current;
    if (i - 2 >= from) table.keep(row, i - 2, 'done');
    vars.set('twoBack', twoBack).set('oneBack', oneBack).mark('oneBack', 'active');
    yield v.frame(15, `${decision} Record ${current} and slide: twoBack = ${twoBack}, oneBack = ${oneBack}.`);
  }

  houses.pointer('i', null).range(null);
  if (ring) ring.pointer('i', null);
  table.pointer('i', null);
  calls.pop();
  yield v.frame(
    17,
    row === 0
      ? `Without house ${n - 1} the best haul is ${oneBack}.`
      : `Without house 0 the best haul is ${oneBack}.`,
  );
  return oneBack;
}

export default trace;
