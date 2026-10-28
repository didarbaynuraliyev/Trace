import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const letter = (code: number) => String.fromCharCode(64 + code);
const prefix = (k: number) => (k === 0 ? 'the empty prefix' : k === 1 ? 'the first digit' : `the first ${k} digits`);

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const n = s.length;
  const digits = v.array('s', s.split(''), { style: 'chars' });
  const dp = v.array('dp[i]  (ways to decode the first i digits)', [1, ...new Array<null>(n).fill(null)]);
  const vars = v.vars();
  const ways = new Array<number>(n + 1).fill(0);
  ways[0] = 1;
  let shown = 0;
  let labelled = false;
  const step = function* (line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (shown >= LIMIT) return;
    shown++;
    yield v.frame(line, note, label);
  };

  dp.pointer('i', 0).keep(0, 'done').mark(0, 'active');
  yield* step(5, 'dp[0] = 1: the empty prefix has exactly one decoding, the empty message. Every other count is built on top of it.');

  for (let i = 1; i <= n; i++) {
    const one = s[i - 1];
    dp.set(i, 0).pointer('i', i).mark(i, 'active');
    digits.range(0, i - 1).mark(i - 1, 'active');
    vars.set('i', i).set('one', one);
    yield* step(
      7,
      i === 1
        ? `dp[1] counts the decodings of "${s[0]}". In general, the last letter of a decoding uses either the last digit alone or the last two digits.`
        : `dp[${i}] counts the decodings of "${s.slice(0, i)}": split by whether the last letter is "${one}" or "${s.slice(i - 2, i)}".`,
    );

    if (one !== '0') {
      ways[i] += ways[i - 1];
      dp.set(i, ways[i]).mark(i, 'active').mark(i - 1, 'compare');
      digits.mark(i - 1, 'found');
      yield* step(9, `'${one}' is a letter on its own (${letter(Number(one))}), so every decoding of ${prefix(i - 1)} can end with it: dp[${i}] += dp[${i - 1}] = ${ways[i - 1]}`);
    } else {
      dp.mark(i, 'active');
      digits.mark(i - 1, 'bad');
      yield* step(8, `No letter has code 0, so '0' can't be the last letter by itself and dp[${i - 1}] adds nothing. This 0 survives only as the end of 10 or 20.`);
    }

    if (i >= 2) {
      const pair = s.slice(i - 2, i);
      const two = Number(pair);
      const valid = pair[0] !== '0' && two <= 26;
      vars.set('two', pair);
      digits.mark([i - 2, i - 1], valid ? 'found' : 'bad');
      if (valid) {
        const before = ways[i];
        ways[i] += ways[i - 2];
        dp.set(i, ways[i]).mark(i, 'active').mark(i - 2, 'compare');
        const insight: boolean = !labelled && before > 0 && ways[i - 2] > 0;
        labelled ||= insight;
        yield* step(
          14,
          `"${pair}" is ${letter(two)}, so every decoding of ${prefix(i - 2)} can end with it: dp[${i}] += dp[${i - 2}] = ${ways[i - 2]}, giving ${before} + ${ways[i - 2]} = ${ways[i]}`,
          insight ? 'insight' : undefined,
        );
      } else {
        const why = pair[0] === '0'
          ? `"${pair}" starts with 0, and no letter code has a leading zero`
          : `${two} is above 26, so "${pair}" is not a letter`;
        dp.mark(i, 'active');
        yield* step(13, `${why}. dp[${i - 2}] adds nothing, so dp[${i}] stays ${ways[i]}.`);
      }
    }
    dp.keep(i, ways[i] === 0 ? 'bad' : 'done');
  }

  if (shown >= LIMIT) v.frame(null, '');
  dp.pointer('i', n).mark(n, 'found');
  digits.range(null);
  vars.set('dp[n]', ways[n]);
  yield v.frame(
    18,
    ways[n] === 0
      ? `dp[${n}] = 0: some digit can't be placed in any valid piece, so the string has no decoding.`
      : `dp[${n}] = ${ways[n]}: that many ways to cut the whole string into letters.`,
  );
  return ways[n];
};

export default trace;
