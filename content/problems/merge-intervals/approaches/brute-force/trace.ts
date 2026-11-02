import type { TraceFn } from '@viz';

type Interval = [number, number];

const show = ([s, e]: Interval) => `[${s},${e}]`;

const trace: TraceFn<{ intervals: number[][] }> = function* ({ intervals }, v) {
  const n = intervals.length;
  const arr = v.array('groups', []);
  const vars = v.vars();
  const groups: Interval[] = [];
  let checks = 0;
  let scans = 0;

  for (const [s, e] of intervals) groups.push([s, e]);
  arr.setAll(groups.map(show));
  vars.set('pair checks', checks).set('scans', scans);
  yield v.frame(
    5,
    `Copy all ${n} intervals into a list of groups, so merging never changes the input. Then keep merging any overlapping pair until none is left.`,
  );

  let changed = true;
  while (changed) {
    scans++;
    arr.pointer('i', null).pointer('j', null);
    vars.set('scans', scans).mark('scans', 'active');
    yield v.frame(
      9,
      scans === 1
        ? 'Scan every pair (i, j) with i < j for one that overlaps.'
        : `Scan number ${scans}: start again from the very first pair.`,
    );

    changed = false;
    scan: for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const a = groups[i];
        const b = groups[j];
        checks++;
        arr.pointer('i', i).pointer('j', j).mark(i, 'active').mark(j, 'compare');
        vars.set('pair checks', checks).mark('pair checks', 'active');
        if (a[0] <= b[1] && b[0] <= a[1]) {
          const [as, ae] = a;
          a[0] = Math.min(a[0], b[0]);
          a[1] = Math.max(a[1], b[1]);
          arr.set(i, show(a)).mark(i, 'found').mark(j, 'done');
          yield v.frame(
            22,
            `${show([as, ae])} and ${show(b)} overlap: each starts no later than the other ends (${as} ≤ ${b[1]} and ${b[0]} ≤ ${ae}). Group ${i} grows to their union ${show(a)}.`,
          );
          groups.splice(j, 1);
          arr.setAll(groups.map(show)).pointer('i', null).pointer('j', null).mark(i, 'found');
          yield v.frame(
            24,
            `Group ${i} now covers ${show(b)}, so remove group ${j}. The grown group might now reach a group that was already checked, so this scan stops and the search starts over.`,
          );
          changed = true;
          break scan;
        }
        const gap = a[1] < b[0] ? `${show(a)} ends at ${a[1]} before ${show(b)} starts at ${b[0]}` : `${show(b)} ends at ${b[1]} before ${show(a)} starts at ${a[0]}`;
        yield v.frame(20, `${gap}: no shared point, so they stay apart.`);
      }
    }
  }

  arr.pointer('i', null).pointer('j', null);
  vars.mark('pair checks', 'active');
  yield v.frame(
    28,
    `A full scan found no overlapping pair, so every group is final. That took ${checks} pair checks in ${scans} scans.`,
  );

  groups.sort((x, y) => x[0] - y[0]);
  arr.setAll(groups.map(show)).keep(Array.from({ length: groups.length }, (_, k) => k), 'found');
  yield v.frame(
    11,
    `Sort the groups by start, because the answer must be ordered. With 2·10⁵ intervals and no overlaps, the single scan alone would check about 2·10¹⁰ pairs.`,
  );
  return groups.map(([s, e]) => [s, e]);
};

export default trace;
