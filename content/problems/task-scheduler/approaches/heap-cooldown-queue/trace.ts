import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ tasks: string[]; n: number }> = function* ({ tasks, n }, v) {
  const arr = v.array('tasks', tasks, { style: 'chars' });
  const heapTree = v.tree('maxHeap  (remaining counts)');
  const coolQ = v.queue('cooldown  (rem @ readyTime)');
  const timeline = v.array('simulated ticks', [] as string[]);
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const freq = new Array<number>(26).fill(0);
  for (const t of tasks) freq[t.charCodeAt(0) - 65]++;

  const heap: number[] = [];
  const pushHeap = (val: number) => {
    heap.push(val);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p] >= heap[i]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
    heapTree.setLevelOrder(heap);
  };
  const popHeap = (): number => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        if (l >= heap.length) break;
        const c = r < heap.length && heap[r] > heap[l] ? r : l;
        if (heap[i] >= heap[c]) break;
        [heap[i], heap[c]] = [heap[c], heap[i]];
        i = c;
      }
    }
    heapTree.setLevelOrder(heap);
    return top;
  };

  for (const f of freq) {
    if (f > 0) pushHeap(f);
  }
  arr.keep(Array.from({ length: tasks.length }, (_, i) => i), 'done');
  vars.set('n', n).set('time', 0).set('heap ops', heap.length);
  yield* emit(10, `Count frequencies and seed maxHeap with ${heap.length} positive task count${heap.length === 1 ? '' : 's'}`);

  const cooldown: [number, number][] = [];
  let time = 0;
  let heapOps = heap.length;

  while (heap.length > 0 || cooldown.length > 0) {
    time++;
    vars.set('time', time).mark('time', 'active');

    if (cooldown.length > 0 && cooldown[0][1] === time) {
      const [rem] = cooldown.shift()!;
      coolQ.shift();
      pushHeap(rem);
      heapOps++;
      vars.set('heap ops', heapOps).mark('heap ops', 'bad');
      yield* emit(18, `t = ${time}: cooldown expired → return count ${rem} to maxHeap`);
    }

    if (heap.length > 0) {
      const ranFrom = popHeap();
      const remaining = ranFrom - 1;
      heapOps++;
      timeline.push(`run(${ranFrom}→${remaining})`).mark(timeline.length - 1, 'active');
      vars.set('heap ops', heapOps).mark('heap ops', 'bad');
      if (remaining > 0) {
        const ready = time + n + 1;
        cooldown.push([remaining, ready]);
        coolQ.push(`${remaining}@t=${ready}`).mark(coolQ.length - 1, 'active');
        yield* emit(
          23,
          `t = ${time}: run highest remaining count (${ranFrom} → ${remaining}); cool down until t = ${ready}`,
        );
      } else {
        yield* emit(21, `t = ${time}: run final copy of task (${ranFrom} → 0)`);
      }
    } else {
      timeline.push('idle').mark(timeline.length - 1, 'bad');
      yield* emit(16, `t = ${time}: maxHeap empty while ${cooldown.length} task type cools down → sit idle`);
    }
  }

  vars.mark('heap ops', 'bad');
  yield v.frame(
    26,
    `Return time = ${time} (simulated all ${time} ticks with ${heapOps} heap operations; formula computes this in O(m) without tick simulation)`,
  );
  return time;
};

export default trace;
