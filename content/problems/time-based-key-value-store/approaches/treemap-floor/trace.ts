import type { TraceFn } from '@viz';

type Arg = string | number;

const trace: TraceFn<{ ops: string[]; args: Arg[][] }> = function* ({ ops, args }, v) {
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i].join(', ')})`)));
  const store = v.map('history  (key → TreeMap<timestamp, value>)');
  const vars = v.vars();
  const history = new Map<string, [number, string][]>();
  const out: (string | null)[] = [null];
  let treeInserts = 0;

  vars.set('key', '–').set('timestamp', '–').set('treeInserts', 0).set('returned', '–');
  calls.pointer('op', 0).keep(0, 'done');
  yield v.frame(4, 'Empty store. Each key keeps a red-black TreeMap sorted by timestamp.');

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    const key = String(args[i][0]);

    if (ops[i] === 'set') {
      const value = String(args[i][1]);
      const time = Number(args[i][2]);
      const list = history.get(key) ?? [];
      list.push([time, value]);
      list.sort((a, b) => a[0] - b[0]);
      history.set(key, list);
      treeInserts++;
      store.set(key, list.map(([t, val]) => `${t}→${val}`)).mark(key, 'active');
      vars.set('key', key).set('timestamp', time).set('treeInserts', treeInserts).set('returned', '–');
      if (list.length > 1) vars.mark('treeInserts', 'bad');
      out.push(null);
      yield v.frame(
        8,
        list.length === 1
          ? `Insert (${time}, "${value}") as the root of "${key}"'s TreeMap.`
          : `TreeMap.put(${time}, "${value}") walks O(log n) tree nodes and rebalances — even though ${time} is guaranteed larger than every earlier timestamp.`,
      );
    } else {
      const time = Number(args[i][1]);
      const list = history.get(key);
      vars.set('key', key).set('timestamp', time);
      out.push('');
      if (!list) {
        vars.set('returned', '""').mark('returned', 'found');
        calls.mark(i, 'found');
        yield v.frame(14, `"${key}" has no TreeMap yet — return "".`, 'aha');
      } else {
        store.mark(key, 'compare');
        let lo = 0;
        let hi = list.length - 1;
        let match: [number, string] | null = null;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (list[mid][0] <= time) {
            match = list[mid];
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }
        const ans = match ? match[1] : '';
        out[out.length - 1] = ans;
        vars.set('floorEntry', match ? `${match[0]}→"${match[1]}"` : 'null').set('returned', `"${ans}"`).mark('returned', 'found');
        calls.mark(i, 'found');
        yield v.frame(
          17,
          match
            ? `floorEntry(${time}) walks "${key}"'s TreeMap in O(log n) and finds ${match[0]} → "${ans}".`
            : `floorEntry(${time}) returns null (all versions are newer than ${time}) → return "".`,
          'aha',
        );
      }
    }
    calls.keep(i, 'done');
  }

  return out;
};

export default trace;
