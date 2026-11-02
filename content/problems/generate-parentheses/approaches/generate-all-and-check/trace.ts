import type { TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const len = 2 * n;
  const current = v.array('current', new Array<string | null>(len).fill(null), { style: 'chars' });
  const vars = v.vars();
  const list = n <= 5 ? v.array('result', []) : null;
  const results: string[] = [];

  let checked = 0;
  let rejected = 0;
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

  vars.set('n', n).set('checked', 0).set('rejected', 0).set('found', 0);
  const f0 = emit(
    4,
    `Try every '(' / ')' string of length ${len} (${1 << len} candidates in all) and check each completed string for balance.`,
  );
  if (f0) yield f0;

  const chars = new Array<string>(len);

  function* generate(pos: number): Generator<ReturnType<typeof v.frame>, void, void> {
    if (pos === len) {
      checked++;
      const candidate = chars.join('');
      let balance = 0;
      let failAt = -1;
      for (let i = 0; i < len; i++) {
        balance += chars[i] === '(' ? 1 : -1;
        if (balance < 0) {
          failAt = i;
          break;
        }
      }
      const ok = failAt === -1 && balance === 0;
      if (ok) {
        results.push(candidate);
      } else {
        rejected++;
      }

      if (!capped) {
        current.setAll(chars);
        vars.set('checked', checked).set('rejected', rejected).set('found', results.length);
        if (ok) {
          list?.push(candidate).mark(results.length - 1, 'found');
          vars.set('balance', 0).mark('found', 'found');
          current.mark(Array.from({ length: len }, (_, k) => k), 'found');
          const f = emit(11, `"${candidate}": balance stays ≥ 0 and ends at 0 — valid #${results.length}.`);
          if (f) yield f;
        } else if (failAt >= 0) {
          vars.set('balance', -1).mark('rejected', 'bad');
          for (let k = 0; k < failAt; k++) current.mark(k, 'done');
          current.mark(failAt, 'bad');
          for (let k = failAt + 1; k < len; k++) current.mark(k, 'muted');
          const f = emit(
            26,
            failAt === 0
              ? `"${candidate}": starts with ')', so balance drops to −1 at index 0 — broken immediately, yet all ${len} slots were still filled.`
              : `"${candidate}": ')' at index ${failAt} has no matching '(' (balance = −1) — reject.`,
          );
          if (f) yield f;
        } else {
          vars.set('balance', balance).mark('rejected', 'bad');
          current.mark(Array.from({ length: len }, (_, k) => k), 'bad');
          const f = emit(
            29,
            `"${candidate}": ends with balance = ${balance} (${balance} unmatched '(' left open) — reject.`,
          );
          if (f) yield f;
        }
      }
      return;
    }

    chars[pos] = '(';
    yield* generate(pos + 1);
    chars[pos] = ')';
    yield* generate(pos + 1);
  }

  yield* generate(0);

  vars.set('checked', checked).set('rejected', rejected).set('found', results.length).mark('found', 'found');
  if (rejected > 0) vars.mark('rejected', 'bad');
  yield v.frame(
    5,
    capped
      ? `Animation capped early; checked all ${checked} strings: ${results.length} balanced, ${rejected} discarded.`
      : `Checked all ${checked} strings of length ${len}: only ${results.length} balanced, while ${rejected} were built and thrown away.`,
    'aha',
  );
  return results;
};

export default trace;
