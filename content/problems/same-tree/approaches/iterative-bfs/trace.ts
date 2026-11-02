import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ p: (number | null)[]; q: (number | null)[] }> = function* ({ p, q }, v) {
  const tp = v.tree('p', p);
  const tq = v.tree('q', q);
  const queue = v.queue('queue  (paired positions)');
  const vars = v.vars();
  const showP = (id: string | null) => (id === null ? 'null' : String(tp.value(id)));
  const showQ = (id: string | null) => (id === null ? 'null' : String(tq.value(id)));

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const pairs: [string | null, string | null][] = [[tp.root, tq.root]];
  queue.push(`(${showP(tp.root)}, ${showQ(tq.root)})`).mark(0, 'active');
  let maxQ = 1;
  vars.set('max queue pairs', 1);
  yield* emit(4, 'Seed the queue with the root pair (p, q)');

  while (pairs.length > 0) {
    const [a, b] = pairs.shift()!;
    queue.shift();
    tp.pointer('a', a);
    tq.pointer('b', b);

    if (a === null && b === null) {
      yield* emit(10, 'Both positions are null: shapes match here, continue');
      continue;
    }

    if (a === null || b === null || tp.value(a) !== tq.value(b)) {
      if (a !== null) tp.keep(a, 'bad').mark(a, 'bad');
      if (b !== null) tq.keep(b, 'bad').mark(b, 'bad');
      yield v.frame(13, `Mismatch (${showP(a)} vs ${showQ(b)}): return false immediately`);
      return false;
    }

    tp.mark(a, 'active').keep(a, 'found');
    tq.mark(b, 'active').keep(b, 'found');
    pairs.push([tp.left(a), tq.left(b)]);
    pairs.push([tp.right(a), tq.right(b)]);
    queue.push(`(${showP(tp.left(a))}, ${showQ(tq.left(b))})`);
    queue.push(`(${showP(tp.right(a))}, ${showQ(tq.right(b))})`);
    if (pairs.length > maxQ) maxQ = pairs.length;
    vars.set('max queue pairs', maxQ);
    yield* emit(16, `Both hold ${tp.value(a)}: enqueue left pair and right pair`);
  }

  tp.pointer('a', null);
  tq.pointer('b', null);
  yield v.frame(18, `Queue drained with no mismatches: return true (peaked at ${maxQ} queued pairs)`);
  return true;
};

export default trace;
