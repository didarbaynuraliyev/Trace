import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const letter = (code: number) => String.fromCharCode(64 + code);
const prefix = (k: number) => (k === 0 ? 'the empty prefix' : k === 1 ? 'the first digit' : `the first ${k} digits`);

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const digits = v.array('s', s.split(''), { style: 'chars' });
  const dp = v.array('dp[i]  (ways to decode the first i digits; faded = no longer stored)', [1, ...new Array<null>(n).fill(null)]);
  const vars = v.vars();
  let twoBack = 0;
  let oneBack = 1;
  let shown = 0;
  let labelled = false;
  const step = function* (line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (shown >= LIMIT) return;
    shown++;
    yield v.frame(line, note, label);
  };

  vars.set('twoBack', twoBack).set('oneBack', oneBack);
  dp.pointer('oneBack', 0).keep(0, 'done').mark(0, 'active');
  vars.mark('oneBack', 'active');
  yield* step(
    4,
    'oneBack = dp[0] = 1: the empty prefix has exactly one decoding, the empty message. Every count is built on top of it. twoBack has nothing to stand for yet, and it is not read before i = 2.',
  );

  for (let i = 1; i <= n; i++) {
    const one = s[i - 1];
    let current = 0;
    dp.set(i, 0).pointer('i', i).mark(i, 'active');
    digits.range(0, i - 1).mark(i - 1, 'active');
    vars.set('i', i).set('current', current).mark('current', 'active');
    yield* step(
      7,
      i === 1
        ? `current will be dp[1], the decodings of "${s[0]}". The last letter of a decoding uses either the last digit alone or the last two digits.`
        : `current will be dp[${i}], the decodings of "${s.slice(0, i)}": split by whether the last letter is "${one}" or "${s.slice(i - 2, i)}". Only oneBack = dp[${i - 1}] and twoBack = dp[${i - 2}] are needed.`,
    );

    if (one !== '0') {
      current += oneBack;
      dp.set(i, current).mark(i, 'active').mark(i - 1, 'compare');
      digits.mark(i - 1, 'found');
      vars.set('current', current).mark('current', 'active').mark('oneBack', 'compare');
      yield* step(9, `'${one}' is a letter on its own (${letter(Number(one))}), so every decoding of ${prefix(i - 1)} can end with it: current += oneBack = ${oneBack}`);
    } else {
      dp.mark(i, 'active');
      digits.mark(i - 1, 'bad');
      vars.mark('oneBack', 'muted');
      yield* step(8, `No letter has code 0, so '0' can't be the last letter by itself and oneBack adds nothing. This 0 survives only as the end of 10 or 20.`);
    }

    if (i >= 2) {
      const pair = s.slice(i - 2, i);
      const two = Number(pair);
      const valid = pair[0] !== '0' && two <= 26;
      digits.mark([i - 2, i - 1], valid ? 'found' : 'bad');
      if (valid) {
        const before = current;
        current += twoBack;
        dp.set(i, current).mark(i, 'active').mark(i - 2, 'compare');
        vars.set('current', current).mark('current', 'active').mark('twoBack', 'compare');
        const insight: boolean = !labelled && before > 0 && twoBack > 0;
        labelled ||= insight;
        yield* step(
          14,
          `"${pair}" is ${letter(two)}, so every decoding of ${prefix(i - 2)} can end with it: current += twoBack = ${twoBack}, giving ${before} + ${twoBack} = ${current}`,
          insight ? 'insight' : undefined,
        );
      } else {
        const why = pair[0] === '0'
          ? `"${pair}" starts with 0, and no letter code has a leading zero`
          : `${two} is above 26, so "${pair}" is not a letter`;
        dp.mark(i, 'active');
        vars.mark('twoBack', 'muted');
        yield* step(13, `${why}. twoBack adds nothing, so current stays ${current}.`);
      }
    }

    const dropped = twoBack;
    twoBack = oneBack;
    oneBack = current;
    dp.keep(i, current === 0 ? 'bad' : 'done');
    if (i >= 2) dp.keep(i - 2, 'muted');
    dp.pointer('twoBack', i - 1).pointer('oneBack', i).pointer('i', null);
    digits.range(null);
    vars.set('twoBack', twoBack).set('oneBack', oneBack).mark('twoBack', 'active').mark('oneBack', 'active');
    yield* step(
      18,
      i === n
        ? `Slide one digit: oneBack = current = ${current}, the count for the whole string.`
        : i >= 2
          ? `Slide one digit: twoBack = ${twoBack}, oneBack = ${oneBack}. dp[${i - 2}] = ${dropped} is never read again, so it is dropped.`
          : `Slide one digit: twoBack = dp[0] = ${twoBack}, oneBack = dp[1] = ${oneBack}.`,
    );
  }

  if (shown >= LIMIT) v.frame(null, '');
  dp.pointer('i', null).mark(n, oneBack === 0 ? 'bad' : 'found');
  vars.mark('oneBack', oneBack === 0 ? 'bad' : 'found');
  yield v.frame(
    20,
    oneBack === 0
      ? `oneBack = dp[${n}] = 0: some digit can't be placed in any valid piece, so the string has no decoding. Two variables were enough for all ${n} digits.`
      : `oneBack = dp[${n}] = ${oneBack}: that many ways to cut the whole string into letters, kept in two variables instead of ${n + 1} table cells.`,
  );
  return oneBack;
};

export default trace;
