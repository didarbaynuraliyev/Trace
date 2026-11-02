import type { TraceFn } from '@viz';

type Arg = string | number;
const LIMIT = 1500;

const trace: TraceFn<{ ops: string[]; args: Arg[][] }> = function* ({ ops, args }, v) {
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i].join(', ')})`)));
  const store = v.map('history  (key → timestamp: value)');
  const stamps = v.array('timestamps of the key being scanned', []);
  const vars = v.vars();
  const history = new Map<string, [number, string][]>();
  const out: (string | null)[] = [null];
  let shown = 0;
  let checks = 0;
  let frames = 0;
  let capped = false;

  const emit = (line: number, note: string, label?: string) => {
    if (frames >= LIMIT) {
      capped = true;
      return null;
    }
    frames++;
    return v.frame(line, note, label);
  };

  const resetScan = (values: number[]) => {
    for (let k = 0; k < shown; k++) stamps.keep(k, null);
    stamps.setAll(values).pointer('i', null);
    shown = values.length;
  };

  vars.set('checks', 0).set('returned', '–');
  calls.pointer('op', 0).keep(0, 'done');
  const f0 = emit(7, 'Empty store. set() appends in O(1), while get() walks backwards from the newest version.');
  if (f0) yield f0;

  for (let opIdx = 1; opIdx < ops.length; opIdx++) {
    const key = String(args[opIdx][0]);

    if (ops[opIdx] === 'set') {
      const value = String(args[opIdx][1]);
      const time = Number(args[opIdx][2]);
      const list = history.get(key) ?? [];
      list.push([time, value]);
      history.set(key, list);
      out.push(null);

      if (!capped) {
        calls.pointer('op', opIdx).mark(opIdx, 'active');
        store.set(key, list.map(([t, val]) => `${t}: ${val}`)).mark(key, 'active');
        resetScan([]);
        vars.set('key', key).set('timestamp', time).set('returned', '–');
        const fs = emit(11, `Append ${time}: "${value}" to "${key}" (${list.length} version${list.length === 1 ? '' : 's'}).`);
        if (fs) yield fs;
        calls.keep(opIdx, 'done');
      }
    } else {
      const time = Number(args[opIdx][1]);
      const list = history.get(key) ?? [];
      if (!capped) {
        calls.pointer('op', opIdx).mark(opIdx, 'active');
        resetScan(list.map(([t]) => t));
        vars.set('key', key).set('timestamp', time).set('returned', '–');
        if (history.has(key)) store.mark(key, 'compare');
      }

      let foundVal = '';
      let matched = false;
      for (let i = list.length - 1; i >= 0; i--) {
        checks++;
        const [t, val] = list[i];
        if (t <= time) {
          foundVal = val;
          matched = true;
          if (!capped) {
            stamps.pointer('i', i).keep(i, 'found').mark(i, 'found');
            vars.set('checks', checks).set('returned', `"${val}"`).mark('returned', 'found');
            calls.mark(opIdx, 'found');
            const fg = emit(18, `entries[${i}] has timestamp ${t} ≤ ${time}: return "${val}".`);
            if (fg) yield fg;
          }
          break;
        }
        if (!capped) {
          stamps.pointer('i', i).mark(i, 'bad').keep(i, 'bad');
          vars.set('checks', checks).mark('checks', 'bad');
          const fg = emit(17, `entries[${i}] has timestamp ${t} > ${time} (too new) — step back one by one.`);
          if (fg) yield fg;
        }
      }

      out.push(foundVal);
      if (!matched && !capped) {
        stamps.pointer('i', null);
        vars.set('checks', checks).set('returned', '""').mark('returned', 'found');
        calls.mark(opIdx, 'found');
        const fg = emit(
          21,
          list.length === 0
            ? `"${key}" has no history — return "".`
            : `Scanned all ${list.length} version${list.length === 1 ? '' : 's'} without finding timestamp ≤ ${time} — return "".`,
        );
        if (fg) yield fg;
      }
      if (!capped) calls.keep(opIdx, 'done');
    }
  }

  return out;
};

export default trace;
