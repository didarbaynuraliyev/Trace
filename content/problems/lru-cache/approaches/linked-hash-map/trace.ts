import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ ops: string[]; args: number[][] }> = function* ({ ops, args }, v) {
  const calls = v.array(
    'calls',
    ops.map((op, i) => (i === 0 ? `new(${args[0][0]})` : `${op}(${args[i].join(', ')})`)),
  );
  const cache = v.map('cache  (LinkedHashMap, accessOrder = true: top is eldest)');
  const vars = v.vars();

  const capacity = args[0][0];
  const out: (number | null)[] = [null];
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  calls.pointer('op', 0).keep(0, 'done');
  vars.set('size', `0 / ${capacity}`);
  yield* emit(
    5,
    `Construct LinkedHashMap(capacity=${capacity}, 0.75f, accessOrder=true) with removeEldestEntry(size() > ${capacity})`,
  );

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    const key = args[i][0];

    if (ops[i] === 'get') {
      if (!cache.has(key)) {
        calls.mark(i, 'bad');
        vars.set('last get', -1).mark('last get', 'bad');
        out.push(-1);
        yield* emit(14, `get(${key}): cache.getOrDefault(${key}, -1) → -1 (miss)`);
      } else {
        const val = cache.get(key) as number;
        cache.delete(key);
        cache.set(key, val).mark(key, 'found');
        vars.set('last get', val).mark('last get', 'found');
        out.push(val);
        yield* emit(
          14,
          `get(${key}) → ${val}: accessOrder=true internally relinks ${key} to the newest end in O(1)`,
        );
      }
    } else {
      const val = args[i][1];
      out.push(null);
      const existed = cache.has(key);
      if (existed) cache.delete(key);
      cache.set(key, val).mark(key, 'active');
      yield* emit(
        18,
        existed
          ? `put(${key}, ${val}): update value and move ${key} to the newest end`
          : `put(${key}, ${val}): insert ${key} at the newest end`,
      );

      if (cache.size > capacity) {
        const eldestKey = cache.keys[0] as number;
        cache.mark(eldestKey, 'bad');
        yield* emit(
          8,
          `removeEldestEntry: size (${cache.size}) > ${capacity} is true, so LinkedHashMap evicts eldest key ${eldestKey}`,
        );
        cache.delete(eldestKey);
      }
      vars.set('size', `${cache.size} / ${capacity}`);
    }
    calls.keep(i, 'done');
  }

  return out;
};

export default trace;
