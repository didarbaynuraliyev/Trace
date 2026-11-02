import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ ops: string[]; args: number[][] }> = function* ({ ops, args }, v) {
  const calls = v.array(
    'calls',
    ops.map((op, i) => (i === 0 ? `new(${args[0][0]})` : `${op}(${args[i].join(', ')})`)),
  );
  const orderArr = v.array('order  (ArrayList: oldest → newest)', [] as number[]);
  const map = v.map('values  (key → value)');
  const vars = v.vars();

  const capacity = args[0][0];
  const values = new Map<number, number>();
  const order: number[] = [];
  const out: (number | null)[] = [null];
  let shifts = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  calls.pointer('op', 0).keep(0, 'done');
  vars.set('size', `0 / ${capacity}`).set('list scan/shift steps', 0);
  yield* emit(7, `Create cache with capacity ${capacity}; recency is tracked in an ArrayList`);

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    const key = args[i][0];

    if (ops[i] === 'get') {
      const val = values.get(key);
      if (val === undefined) {
        calls.mark(i, 'bad');
        out.push(-1);
        yield* emit(13, `get(${key}): key ${key} is missing → return -1`);
        calls.keep(i, 'done');
        continue;
      }
      const pos = order.indexOf(key);
      const cost = pos + 1 + (order.length - 1 - pos);
      shifts += cost;
      for (let k = 0; k < order.length; k++) orderArr.mark(k, 'bad');
      order.splice(pos, 1);
      order.push(key);
      orderArr.setAll([...order]).mark(order.length - 1, 'active');
      map.mark(key, 'found');
      vars.set('list scan/shift steps', shifts).mark('list scan/shift steps', 'bad');
      out.push(val);
      yield* emit(
        15,
        `get(${key}) = ${val}: order.remove(key) scans to index ${pos} and shifts suffix (${cost} linear list steps)`,
      );
    } else {
      const val = args[i][1];
      out.push(null);
      if (values.has(key)) {
        values.set(key, val);
        map.set(key, val).mark(key, 'active');
        const pos = order.indexOf(key);
        const cost = pos + 1 + (order.length - 1 - pos);
        shifts += cost;
        for (let k = 0; k < order.length; k++) orderArr.mark(k, 'bad');
        order.splice(pos, 1);
        order.push(key);
        orderArr.setAll([...order]).mark(order.length - 1, 'active');
        vars.set('list scan/shift steps', shifts).mark('list scan/shift steps', 'bad');
        yield* emit(
          23,
          `put(${key}, ${val}): update existing key and scan/shift order from index ${pos} (${cost} linear steps)`,
        );
      } else {
        if (values.size === capacity) {
          const oldest = order.shift() as number;
          const shiftCost = Math.max(1, order.length);
          shifts += shiftCost;
          values.delete(oldest);
          map.delete(oldest);
          orderArr.setAll([...order]);
          for (let k = 0; k < order.length; k++) orderArr.mark(k, 'bad');
          vars.set('list scan/shift steps', shifts).mark('list scan/shift steps', 'bad');
          yield* emit(
            28,
            `Cache full: order.remove(0) evicts key ${oldest} and shifts all ${order.length} remaining entries left`,
          );
        }
        values.set(key, val);
        order.push(key);
        map.set(key, val).mark(key, 'active');
        orderArr.setAll([...order]).mark(order.length - 1, 'found');
        vars.set('size', `${values.size} / ${capacity}`);
        yield* emit(32, `Insert ${key} → ${val} at the most recent end of order`);
      }
    }
    calls.keep(i, 'done');
  }

  return out;
};

export default trace;
