import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const wrap = (x: number) => (x < 0 ? `(${x})` : `${x}`);
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const trace: TraceFn<{ points: number[][] }> = function* ({ points }, v) {
  const n = points.length;
  const coords = v.array('points', points.map(([x, y]) => `${x},${y}`));
  const plane = v.graph('plane  (green = tree links, blue = cheapest crossing link so far)');
  const vars = v.vars();
  const inTree = new Array<boolean>(n).fill(false);
  inTree[0] = true;
  let total = 0;
  let measured = 0;
  let repeats = 0;
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  points.forEach(([x, y], i) => plane.node(i, i, { x, y }));
  plane.keep(0, 'found');
  coords.keep(0, 'done');
  vars.set('total', 0).set('distances measured', 0).set('measured again', 0);
  yield v.frame(
    5,
    n === 1
      ? 'Point 0 is the whole tree already.'
      : 'Point 0 starts the tree. Each step looks for the cheapest link from a tree point to an outside point by measuring every such pair, and nothing is remembered from one step to the next.',
  );

  let newest = 0;
  let explainedRepeat = false;
  for (let added = 1; added < n; added++) {
    let cheapest = Infinity;
    let pick = -1;
    let from = -1;
    const inside = added;
    const outside = n - added;
    let stepMeasured = 0;
    vars.set('cheapest', '∞').set('pick', -1);
    if (live()) {
      vars.mark('distances measured', 'active');
      yield v.frame(
        8,
        added === 1
          ? `Step 1: 1 tree point × ${plural(outside, 'outside point')} = ${plural(outside, 'pair')} to measure.`
          : `Step ${added}: ${inside} tree points × ${plural(outside, 'outside point')} = ${inside * outside} pairs to measure. Only the ${plural(outside, 'pair')} with the newest point ${newest} ${outside === 1 ? 'is' : 'are'} new; the other ${(inside - 1) * outside} ${(inside - 1) * outside === 1 ? 'was' : 'were'} measured last step too.`,
      );
    }

    for (let a = 0; a < n; a++) {
      if (!inTree[a]) continue;
      for (let b = 0; b < n; b++) {
        if (inTree[b]) continue;
        const d = Math.abs(points[a][0] - points[b][0]) + Math.abs(points[a][1] - points[b][1]);
        const repeat = added > 1 && a !== newest;
        measured++;
        stepMeasured++;
        if (repeat) repeats++;
        vars.set('distances measured', measured).set('measured again', repeats);
        const formula = `|${points[a][0]} − ${wrap(points[b][0])}| + |${points[a][1]} − ${wrap(points[b][1])}| = ${d}`;
        const improves = d < cheapest;
        const old = cheapest;
        if (improves) {
          if (from >= 0) plane.removeEdge(from, pick).keepEdge(from, pick, null);
          cheapest = d;
          pick = b;
          from = a;
          plane.edge(a, b, d).keepEdge(a, b, 'compare');
          vars.set('cheapest', d).set('pick', b);
        }
        if (!live()) continue;
        if (!improves) plane.edge(a, b, d);
        plane.markEdge(a, b, repeat ? 'bad' : 'active').mark(a, 'compare').mark(b, 'active');
        coords.mark(a, 'compare').mark(b, 'active');
        vars.mark('distances measured', 'active');
        if (repeat) vars.mark('measured again', 'bad');
        let note = improves
          ? `${a}–${b}: ${formula}${old === Infinity ? ', the first crossing link of this step' : `, below ${old}, so it is the cheapest so far`}.`
          : `${a}–${b}: ${formula}, not below the cheapest ${cheapest}.`;
        if (repeat && !explainedRepeat) {
          explainedRepeat = true;
          note += ` Red: point ${a} was in the tree last step and ${b} was outside, so this exact distance was already measured once.`;
        }
        yield v.frame(improves ? 20 : 19, note);
        if (!improves) plane.removeEdge(a, b);
      }
    }

    inTree[pick] = true;
    total += cheapest;
    newest = pick;
    plane.keepEdge(from, pick, 'found').keep(pick, 'found');
    coords.keep(pick, 'done');
    vars.set('total', total);
    if (live()) {
      vars.mark('total', 'active');
      yield v.frame(
        26,
        `Add point ${pick} through ${from}–${pick} for ${cheapest}. total = ${total - cheapest} + ${cheapest} = ${total}, after ${plural(stepMeasured, 'measurement')} in this step.`,
      );
    }
  }

  vars.mark('total', 'found').mark('measured again', 'bad');
  const prim = (n * (n - 1)) / 2;
  yield v.frame(
    28,
    n === 1
      ? 'A single point needs no links, so the cost is 0.'
      : `${budget < 0 ? 'The animation skipped the later steps, which repeat the same pattern. ' : ''}All ${n} points are joined for ${total}, after ${measured} distance measurements, ${repeats} of them repeats. Remembering each point's cheapest link (Prim) needs only ${prim}. At 2000 points this version makes about 1.3·10⁹ measurements instead of 2·10⁶.`,
  );
  return total;
};

export default trace;
