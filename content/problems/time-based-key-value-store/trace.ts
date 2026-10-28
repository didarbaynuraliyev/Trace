import type { TraceFn } from '@viz';

type Arg = string | number;

const trace: TraceFn<{ ops: string[]; args: Arg[][] }> = function* ({ ops, args }, v) {
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i].join(', ')})`)));
  const store = v.map('history  (key → timestamp: value, oldest first)');
  const stamps = v.array('timestamps of the key being read', []);
  const vars = v.vars();
  const history = new Map<string, [number, string][]>();
  const out: (string | null)[] = [null];
  let shown = 0;
  let labelled = false;

  const resetSearch = (values: number[]) => {
    for (let k = 0; k < shown; k++) stamps.keep(k, null);
    stamps.setAll(values).pointer('lo', null).pointer('mid', null).pointer('hi', null).range(null);
    shown = values.length;
  };

  for (const name of ['key', 'timestamp', 'lo', 'mid', 'hi', 'answer', 'returned']) vars.set(name, '–');
  calls.pointer('op', 0).keep(0, 'done');
  yield v.frame(7, 'An empty store. Every key will keep a list of its versions, oldest first.');

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    const key = String(args[i][0]);

    if (ops[i] === 'set') {
      const value = String(args[i][1]);
      const time = Number(args[i][2]);
      const list = history.get(key) ?? [];
      list.push([time, value]);
      history.set(key, list);
      store.set(key, list.map(([t, val]) => `${t}: ${val}`)).mark(key, 'active');
      resetSearch([]);
      vars.set('key', key).set('timestamp', time).set('returned', '–');
      out.push(null);
      yield v.frame(11, list.length === 1
        ? `First version of "${key}": a new list holding ${time}: ${value}.`
        : `Append ${time}: ${value} to "${key}". Timestamps for a key only grow, so the list stays sorted with no extra work.`);
    } else {
      const time = Number(args[i][1]);
      const list = history.get(key) ?? [];
      resetSearch(list.map(([t]) => t));
      vars.set('key', key).set('timestamp', time).set('answer', '""').set('returned', '–');
      if (history.has(key)) store.mark(key, 'compare');
      let lo = 0;
      let hi = list.length - 1;
      let answer = '';
      if (list.length > 0) stamps.pointer('lo', lo).pointer('hi', hi).range(lo, hi);
      yield v.frame(18, list.length === 0
        ? `"${key}" was never set, so its list is empty and there is nothing to search. The answer stays "".`
        : `Find the last timestamp ≤ ${time} in "${key}"'s sorted list. Start with answer = "" in case none qualifies.`);

      while (lo <= hi) {
        const mid = lo + Math.floor((hi - lo) / 2);
        const [t, value] = list[mid];
        stamps.pointer('mid', mid).mark(mid, 'active');
        vars.set('lo', lo).set('mid', mid).set('hi', hi).mark('mid', 'active');
        yield v.frame(20, `Probe the middle of [${lo}, ${hi}]: mid = ${mid}, timestamp ${t}.`);

        if (t <= time) {
          for (let k = 0; k < mid; k++) stamps.keep(k, 'muted');
          stamps.keep(mid, 'found');
          answer = value;
          vars.set('answer', `"${answer}"`).mark('answer', 'found');
          const label = labelled ? undefined : 'insight';
          labelled = true;
          yield v.frame(22, `${t} ≤ ${time}, so the version "${value}" was already written by time ${time}. Remember it, but a later version might also qualify.`, label);
          lo = mid + 1;
          vars.set('lo', lo).mark('lo', 'active');
          stamps.pointer('lo', lo < list.length ? lo : null);
          if (lo <= hi) stamps.range(lo, hi);
          else stamps.range(null);
          yield v.frame(23, `Keep searching to the right of mid: lo = ${lo}.`);
        } else {
          for (let k = mid; k <= hi; k++) stamps.keep(k, 'muted');
          stamps.mark(mid, 'bad');
          hi = mid - 1;
          vars.set('hi', hi).mark('hi', 'active');
          stamps.pointer('hi', hi >= 0 ? hi : null);
          if (lo <= hi) stamps.range(lo, hi);
          else stamps.range(null);
          yield v.frame(25, `${t} > ${time}: that version didn't exist yet at time ${time}, and every later one is newer still. hi = mid − 1 = ${hi}.`);
        }
        stamps.pointer('mid', null);
      }

      out.push(answer);
      vars.set('returned', `"${answer}"`).mark('returned', 'found');
      calls.mark(i, 'found');
      yield v.frame(28, list.length === 0
        ? `Return "" for "${key}".`
        : answer === ''
          ? `Every version of "${key}" is newer than ${time}, so nothing existed yet. Return "".`
          : `The search range is empty. The last version at or before ${time} is "${answer}": return it.`, 'aha');
      vars.set('lo', '–').set('mid', '–').set('hi', '–');
    }
    calls.keep(i, 'done');
  }
  return out;
};

export default trace;
