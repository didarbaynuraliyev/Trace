import type { Frame, TraceFn, TreeHandle, Viz } from '@viz';

interface Input {
  ops: string[];
  args: number[][];
}

interface Heap {
  name: string;
  values: number[];
  tree: TreeHandle;
  max: boolean;
}

const node = (i: number) => `t${i}`;
const fmt = (x: number) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const count = (n: number) => `${n} value${n === 1 ? '' : 's'}`;
const above = (h: Heap, a: number, b: number) => (h.max ? a > b : a < b);

const trace: TraceFn<Input> = function* ({ ops, args }, v) {
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : op === 'addNum' ? `add(${args[i][0]})` : 'median')));
  const low: Heap = { name: 'low', values: [], tree: v.tree('low  (max-heap: the smaller half)'), max: true };
  const high: Heap = { name: 'high', values: [], tree: v.tree('high  (min-heap: the larger half)'), max: false };
  const sorted = v.array('for reference only, all values sorted  (shaded = low)', []);
  const vars = v.vars();
  const all: number[] = [];
  const out: (number | null)[] = [null];
  let labelled = false;

  calls.pointer('op', 0).keep(0, 'done');
  yield v.frame(
    5,
    'Split the numbers into two halves: low keeps the smaller half with its largest on top, high keeps the larger half with its smallest on top.',
  );

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    if (ops[i] === 'addNum') {
      const num = args[i][0];
      vars.set('num', num);
      yield* push(low, num, v, 9, low.values.length === 0 ? `low is empty, so ${num} becomes its root` : `${num} always enters low first, whatever its size`);
      const moved = low.values[0];
      low.tree.mark(node(0), 'found');
      yield v.frame(10, `low's largest value ${moved} moves to high. It was the largest in low, so everything left in low is ≤ everything in high.`);
      yield* pop(low, v, 10);
      yield* push(high, moved, v, 10, high.values.length === 0 ? `high is empty, so ${moved} becomes its root` : `${moved} joins high`);
      if (high.values.length > low.values.length) {
        high.tree.mark(node(0), 'bad');
        yield v.frame(
          11,
          `high now holds ${count(high.values.length)} and low only ${low.values.length}. low must keep any extra value, so high's smallest, ${high.values[0]}, goes back.`,
        );
        const back = high.values[0];
        yield* pop(high, v, 12);
        yield* push(low, back, v, 12, low.values.length === 0 ? `low is empty, so ${back} becomes its root` : `${back} rejoins low`);
      } else {
        yield v.frame(11, `low holds ${low.values.length} and high ${high.values.length}: balanced, nothing to move back`);
      }
      all.push(num);
      all.sort((a, b) => a - b);
      sorted.setAll(all).range(0, low.values.length - 1);
      yield v.frame(
        14,
        high.values.length === 0
          ? `Done: low holds the only value so far, and high is empty`
          : `Done: low holds the smallest ${count(low.values.length)}, high the largest ${count(high.values.length)}, and low has ${low.values.length > high.values.length ? 'one more' : 'as many as high'}`,
      );
      out.push(null);
    } else {
      const lowTop = low.values[0];
      if (low.values.length > high.values.length) {
        low.tree.mark(node(0), 'found');
        sorted.mark(low.values.length - 1, 'found');
        vars.set('median', fmt(lowTop)).mark('median', 'found');
        yield v.frame(18, `An odd count: low holds the extra value, so its root ${lowTop} is exactly the middle one`);
        out.push(lowTop);
      } else {
        const highTop = high.values[0];
        const median = (lowTop + highTop) / 2;
        low.tree.mark(node(0), 'found');
        high.tree.mark(node(0), 'found');
        sorted.mark([low.values.length - 1, low.values.length], 'found');
        vars.set('median', fmt(median)).mark('median', 'found');
        const insight = !labelled;
        labelled = true;
        yield v.frame(
          20,
          `An even count: the two middle values are low's root ${lowTop} (largest of the smaller half) and high's root ${highTop} (smallest of the larger half). Median = (${lowTop} + ${highTop}) / 2 = ${fmt(median)}.`,
          insight ? 'insight' : undefined,
        );
        out.push(median);
      }
    }
    calls.keep(i, 'done');
  }
  return out;
};

function* push(h: Heap, value: number, v: Viz, line: number, note: string): Generator<Frame, void, void> {
  const { values, tree } = h;
  values.push(value);
  tree.setLevelOrder(values);
  tree.mark(node(values.length - 1), 'active');
  yield v.frame(line, note);
  let i = values.length - 1;
  let moved = false;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    tree.mark(node(i), 'active').mark(node(parent), 'compare');
    if (!above(h, values[i], values[parent])) {
      yield v.frame(line, `${values[i]} ${h.max ? '≤' : '≥'} its parent ${values[parent]}, so it stays here`);
      return;
    }
    yield v.frame(
      line,
      `${values[i]} ${h.max ? '>' : '<'} its parent ${values[parent]}: in ${h.name} ${h.max ? 'larger' : 'smaller'} values sit higher, so swap them`,
    );
    [values[i], values[parent]] = [values[parent], values[i]];
    tree.setLevelOrder(values);
    i = parent;
    moved = true;
  }
  if (moved) {
    tree.mark(node(0), 'active');
    yield v.frame(line, `${values[0]} is the new root of ${h.name}`);
  }
}

function* pop(h: Heap, v: Viz, line: number): Generator<Frame, void, void> {
  const { values, tree } = h;
  const last = values.pop()!;
  if (values.length === 0) {
    tree.setLevelOrder(values);
    return;
  }
  values[0] = last;
  tree.setLevelOrder(values);
  tree.mark(node(0), 'active');
  if (values.length === 1) return;
  yield v.frame(line, `To fill ${h.name}'s root, move its last value ${last} up and let it sink`);
  let i = 0;
  for (;;) {
    const left = 2 * i + 1;
    const right = left + 1;
    if (left >= values.length) break;
    const child = right < values.length && above(h, values[right], values[left]) ? right : left;
    tree.mark(node(i), 'active').mark(node(child), 'compare');
    if (!above(h, values[child], values[i])) {
      yield v.frame(line, `${values[i]} ${h.max ? '≥' : '≤'} its ${h.max ? 'larger' : 'smaller'} child ${values[child]}: ${h.name} is in order again`);
      return;
    }
    yield v.frame(line, `${values[i]} ${h.max ? '<' : '>'} its ${h.max ? 'larger' : 'smaller'} child ${values[child]}, so swap them`);
    [values[i], values[child]] = [values[child], values[i]];
    tree.setLevelOrder(values);
    i = child;
  }
  tree.mark(node(i), 'active');
  yield v.frame(line, `${values[i]} has reached the bottom: ${h.name} is in order again`);
}

export default trace;
