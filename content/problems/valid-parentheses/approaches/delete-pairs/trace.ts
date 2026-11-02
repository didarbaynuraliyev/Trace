import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

const isPair = (a: string, b: string) => (a === '(' && b === ')') || (a === '[' && b === ']') || (a === '{' && b === '}');

function* run({ s }: { s: string }, v: Viz): Generator<Frame, boolean, void> {
  const cur = v.array('current', s.split(''), { style: 'chars' });
  const nextArr = v.array('next  (StringBuilder)', [], { style: 'chars' });
  const vars = v.vars();
  let current = s;
  let passes = 0;
  let scans = 0;

  vars.set('passes', 0).set('char reads', 0);
  yield v.frame(3, 'Repeatedly scan current, deleting adjacent (), [] and {} pairs into a new string until a pass changes nothing.');

  for (;;) {
    passes++;
    const next: string[] = [];
    cur.setAll(current.split(''));
    nextArr.setAll([]);
    vars.set('passes', passes).mark('passes', passes > 1 ? 'bad' : 'active');

    for (let i = 0; i < current.length; i++) {
      scans++;
      vars.set('char reads', scans).mark('char reads', 'active');
      if (i + 1 < current.length && isPair(current[i], current[i + 1])) {
        cur.pointer('i', i).mark([i, i + 1], 'found');
        yield v.frame(8, `Pass ${passes}: '${current[i]}${current[i + 1]}' at ${i}..${i + 1} is a matching pair—drop both.`);
        i++;
      } else {
        next.push(current[i]);
        cur.pointer('i', i).mark(i, passes > 1 ? 'bad' : 'active');
        nextArr.push(current[i]).mark(next.length - 1, 'active');
        yield v.frame(10, `Pass ${passes}: copy '${current[i]}' into next (${passes > 1 ? 're-copied again' : 'waiting for inner pairs to vanish'}).`);
      }
    }

    cur.pointer('i', null);
    if (next.length === current.length) {
      const ok = current.length === 0;
      if (!ok) {
        for (let k = 0; k < current.length; k++) cur.keep(k, 'bad');
      }
      yield v.frame(
        14,
        ok
          ? `current is empty after ${passes} passes (${scans} reads) → return true.`
          : `Pass ${passes} removed nothing from "${current}", so no more pairs can collapse → return false.`,
        'aha',
      );
      return ok;
    }

    current = next.join('');
    cur.setAll(current.split(''));
    yield v.frame(16, `End of pass ${passes}: current shrinks to "${current}" (length ${current.length}).`);
  }
}

const trace: TraceFn<{ s: string }> = (input, v) => capped(run(input, v));

export default trace;
