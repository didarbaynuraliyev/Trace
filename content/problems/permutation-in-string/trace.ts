import type { TraceFn } from '@viz';

const trace: TraceFn<{ s1: string; s2: string }> = function* ({ s1, s2 }, v) {
  const pattern = v.array('s1', s1.split(''), { style: 'chars' });
  const text = v.array('s2', s2.split(''), { style: 'chars' });
  const vars = v.vars();
  const need = v.map('need  (letter → still needed)');
  const m = s1.length;
  const counts: Record<string, number> = {};
  const window = (lo: number, hi: number) => `"${s2.slice(lo, hi + 1)}"`;
  const letters = (n: number) => (n === 1 ? '1 letter' : `${n} letters`);
  let labelled = false;

  for (let i = 0; i < m; i++) {
    const c = s1[i];
    counts[c] = (counts[c] ?? 0) + 1;
    need.set(c, counts[c]).mark(c, 'active');
    pattern.mark(i, 'active');
    yield v.frame(5, `Count the letters of s1: need[${c}] = ${counts[c]}.`);
  }

  let missing = m;
  vars.set('missing', missing).mark('missing', 'active');
  yield v.frame(7, `A window of s2 must supply all ${letters(m)} of s1, so missing starts at ${m}.`);

  for (let right = 0; right < s2.length; right++) {
    const c = s2[right];
    const leaving = right - m;
    vars.set('right', right);
    text.pointer('left', Math.max(0, leaving)).pointer('right', right).range(Math.max(0, leaving), right).mark(right, 'active');

    const before = counts[c] ?? 0;
    counts[c] = before - 1;
    if (before > 0) {
      missing--;
      need.set(c, counts[c]).mark(c, 'found');
      vars.set('missing', missing).mark('missing', 'active');
      const early = missing === 0 && leaving >= 0 ? ` But the window has ${m + 1} letters until '${s2[leaving]}' drops off, so it's too early to check.` : '';
      yield v.frame(11, `'${c}' enters. need[${c}] was ${before} > 0, so it fills a gap: missing drops to ${missing}.${early}`);
    } else {
      need.set(c, counts[c]).mark(c, 'bad');
      const reason = s1.includes(c) ? `the window already has every '${c}' that s1 needs` : `s1 has no '${c}' at all`;
      yield v.frame(13, `'${c}' enters, but ${reason}. It's a surplus (need[${c}] = ${counts[c]}), so missing stays ${missing}.`);
    }

    if (leaving >= 0) {
      const out = s2[leaving];
      counts[out] += 1;
      text.keep(leaving, 'muted').mark(leaving, 'compare').pointer('left', leaving + 1).range(leaving + 1, right);
      const label = labelled ? undefined : 'insight';
      labelled = true;
      if (counts[out] > 0) {
        missing++;
        need.set(out, counts[out]).mark(out, 'bad');
        vars.set('missing', missing).mark('missing', 'bad');
        yield v.frame(
          19,
          `'${out}' drops off the left so the window keeps length ${m}. need[${out}] rises to ${counts[out]} > 0: a needed letter was lost, so missing goes back up to ${missing}.`,
          label,
        );
      } else {
        need.set(out, counts[out]).mark(out, 'compare');
        const why = s1.includes(out)
          ? `need[${out}] rises only to ${counts[out]}, so the window still has every '${out}' that s1 needs`
          : `s1 doesn't use '${out}' (need[${out}] rises to ${counts[out]}), so losing it costs nothing`;
        yield v.frame(17, `'${out}' drops off the left so the window keeps length ${m}. ${why}: missing stays ${missing}.`, label);
      }
    }

    if (missing === 0) {
      for (let i = right - m + 1; i <= right; i++) text.keep(i, 'found');
      text.pointer('left', right - m + 1).range(right - m + 1, right);
      vars.mark('missing', 'found');
      yield v.frame(23, `missing = 0: the window ${window(right - m + 1, right)} holds exactly the letters of s1, so it is a rearrangement of "${s1}".`);
      return true;
    }
    if (right >= m - 1) {
      yield v.frame(22, `The window ${window(right - m + 1, right)} still lacks ${letters(missing)} of s1, so it isn't a rearrangement. Slide on.`);
    }
  }

  text.pointer('left', null).pointer('right', null).range(null);
  vars.mark('missing', 'bad');
  yield v.frame(
    26,
    m > s2.length
      ? `s2 is shorter than s1, so no window of length ${m} exists. The answer is false.`
      : `No window of length ${m} had missing = 0, so no rearrangement of s1 appears in s2.`,
  );
  return false;
};

export default trace;
