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

function* run({ s1, s2 }: { s1: string; s2: string }, v: Viz): Generator<Frame, boolean, void> {
  const m = s1.length;
  const pattern = v.array('s1', s1.split(''), { style: 'chars' });
  const text = v.array('s2', s2.split(''), { style: 'chars' });
  const vars = v.vars();
  const needMap = v.map('need  (s1 counts)');
  const winMap = v.map('window  (current window counts)');

  if (m > s2.length) {
    yield v.frame(5, `s1 (length ${m}) is longer than s2 (length ${s2.length}), so return false.`);
    return false;
  }

  const need = new Array<number>(26).fill(0);
  const window = new Array<number>(26).fill(0);
  for (let i = 0; i < m; i++) {
    need[s1.charCodeAt(i) - 97]++;
    window[s2.charCodeAt(i) - 97]++;
  }
  const syncMaps = () => {
    needMap.clear();
    winMap.clear();
    for (let c = 0; c < 26; c++) {
      const ch = String.fromCharCode(97 + c);
      if (need[c] > 0) needMap.set(ch, need[c]);
      if (window[c] > 0) winMap.set(ch, window[c]);
    }
  };
  const same = () => need.every((v, idx) => v === window[idx]);

  syncMaps();
  for (let i = 0; i < m; i++) pattern.mark(i, 'compare');
  text.pointer('left', 0).pointer('right', m - 1).range(0, m - 1);
  let arrayChecks = 26;
  vars.set('slot comparisons', arrayChecks).mark('slot comparisons', 'active');

  if (same()) {
    for (let i = 0; i < m; i++) text.keep(i, 'found');
    yield v.frame(14, `Initial window "${s2.slice(0, m)}" matches all 26 counts → return true.`, 'aha');
    return true;
  }
  yield v.frame(13, `Initial window "${s2.slice(0, m)}": Arrays.equals compares 26 slots—counts differ.`);

  for (let right = m; right < s2.length; right++) {
    const inCh = s2[right];
    const outCh = s2[right - m];
    window[inCh.charCodeAt(0) - 97]++;
    window[outCh.charCodeAt(0) - 97]--;
    syncMaps();
    if (window[inCh.charCodeAt(0) - 97] > 0) winMap.mark(inCh, 'active');
    text.keep(right - m, 'muted').pointer('left', right - m + 1).pointer('right', right).range(right - m + 1, right);
    arrayChecks += 26;
    vars.set('slot comparisons', arrayChecks).mark('slot comparisons', 'active');

    if (same()) {
      for (let i = right - m + 1; i <= right; i++) text.keep(i, 'found');
      yield v.frame(
        20,
        `+'${inCh}', −'${outCh}' → window "${s2.slice(right - m + 1, right + 1)}" matches all 26 counts (${arrayChecks} slot checks total).`,
        'aha',
      );
      return true;
    }

    text.mark(right, 'active');
    yield v.frame(
      19,
      `+'${inCh}', −'${outCh}' → window "${s2.slice(right - m + 1, right + 1)}": Arrays.equals checks up to 26 slots and finds a mismatch.`,
    );
  }

  text.pointer('left', null).pointer('right', null).range(null);
  yield v.frame(23, `No window matched after comparing 26-slot arrays at ${s2.length - m + 1} positions.`, 'aha');
  return false;
}

const trace: TraceFn<{ s1: string; s2: string }> = (input, v) => capped(run(input, v));

export default trace;
