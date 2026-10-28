import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const flag = (b: boolean) => (b ? 'T' : 'F');

const trace: TraceFn<{ s: string; wordDict: string[] }> = function* ({ s, wordDict }, v) {
  const n = s.length;
  const letters = v.array('s', s.split(''), { style: 'chars' });
  const table = v.array('dp[i]  (can the first i letters be split into words?)', ['T', ...new Array<null>(n).fill(null)]);
  const vars = v.vars();
  const dict = v.set('words');
  const words = new Set(wordDict);
  for (const word of wordDict) dict.add(word);
  let maxLen = 0;
  for (const word of wordDict) maxLen = Math.max(maxLen, word.length);
  const dp = new Array<boolean>(n + 1).fill(false);
  dp[0] = true;
  const from = new Array<number>(n + 1).fill(-1);
  let shown = 0;
  let labelled = false;
  const step = function* (line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (shown >= LIMIT) return;
    shown++;
    yield v.frame(line, note, label);
  };

  vars.set('maxLen', maxLen);
  table.pointer('i', 0).keep(0, 'found').mark(0, 'active');
  yield* step(10, `dp[0] = T: the empty prefix needs no words. The longest word has ${maxLen} letters, so a word ending at i starts no earlier than i − ${maxLen}.`);

  for (let i = 1; i <= n; i++) {
    const lo = Math.max(0, i - maxLen);
    table.set(i, 'F').pointer('i', i).mark(i, 'active');
    letters.range(0, i - 1);
    vars.set('i', i);
    yield* step(
      12,
      i === 1
        ? `dp[1]: can "${s[0]}" be split? In general the last word is s[j..i) for some start j, and the part before j must already be splittable.`
        : `dp[${i}]: can "${s.slice(0, i)}" be split? Try last words s[j..${i}) for j from ${lo} to ${i - 1}.`,
    );

    for (let j = lo; j < i; j++) {
      table.pointer('j', j).mark(i, 'active').mark(j, 'compare');
      vars.set('j', j);
      if (!dp[j]) {
        letters.range(0, i - 1);
        vars.set('piece', '—');
        yield* step(13, `dp[${j}] = F: "${s.slice(0, j)}" can't be split, so no last word may start at ${j}.`);
        continue;
      }
      const piece = s.slice(j, i);
      letters.range(j, i - 1);
      vars.set('piece', piece);
      if (words.has(piece)) {
        dp[i] = true;
        from[i] = j;
        table.set(i, 'T').mark(i, 'found');
        dict.mark(piece, 'found');
        const insight: boolean = !labelled && j > 0;
        labelled ||= insight;
        yield* step(
          14,
          j === 0
            ? `"${piece}" is itself a word, so dp[${i}] = T.`
            : `dp[${j}] = T and "${piece}" is a word, so a valid split of "${s.slice(0, j)}" plus "${piece}" covers "${s.slice(0, i)}": dp[${i}] = T.`,
          insight ? 'insight' : undefined,
        );
        break;
      }
      letters.mark(Array.from({ length: i - j }, (_, k) => j + k), 'bad');
      yield* step(13, `dp[${j}] = T, but "${piece}" is not in the dictionary.`);
    }
    if (!dp[i]) {
      table.pointer('j', null).mark(i, 'bad');
      letters.range(0, i - 1);
      vars.set('piece', '—');
      yield* step(12, `No start j works, so dp[${i}] stays F: "${s.slice(0, i)}" can't be split into words.`);
    }
    table.pointer('j', null).keep(i, dp[i] ? 'found' : 'muted');
  }

  if (shown >= LIMIT) v.frame(null, '');
  letters.range(null);
  table.pointer('i', n).mark(n, dp[n] ? 'found' : 'bad');
  vars.set('dp[n]', flag(dp[n]));
  if (dp[n]) {
    const pieces: string[] = [];
    for (let at = n; at > 0; at = from[at]) pieces.unshift(s.slice(from[at], at));
    yield v.frame(19, `dp[${n}] = T, so the whole string splits. Following the recorded starts back from the end: ${pieces.join(' + ')}.`);
  } else {
    yield v.frame(19, `dp[${n}] = F: no sequence of words covers the whole string.`);
  }
  return dp[n];
};

export default trace;
