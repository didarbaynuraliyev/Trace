import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const trace: TraceFn<{ s: string; wordDict: string[] }> = function* ({ s, wordDict }, v) {
  const n = s.length;
  const letters = v.array('s', s.split(''), { style: 'chars' });
  const reach = v.array('seen[i]  (T = some split reaches cut point i)', new Array<null>(n + 1).fill(null));
  const queue = v.queue('queue  (reachable cut points, not yet expanded)');
  const vars = v.vars();
  const dict = v.set('words');
  const words = new Set(wordDict);
  for (const word of wordDict) dict.add(word);
  let maxLen = 0;
  for (const word of wordDict) maxLen = Math.max(maxLen, word.length);
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  const seen = new Array<boolean>(n + 1).fill(false);
  const pending: number[] = [];
  let lookups = 0;
  seen[0] = true;
  pending.push(0);
  queue.push(0);
  reach.set(0, 'T').keep(0, 'found').mark(0, 'active');
  vars.set('maxLen', maxLen).set('lookups', 0);
  yield v.frame(
    12,
    `Cut point 0, before the first letter, is reachable for free, so it starts the queue. A word is at most ${maxLen} letters long, so from a cut point at start only the ends start + 1 … start + ${maxLen} can work.`,
  );

  let answer = false;
  while (pending.length > 0) {
    const start = pending.shift()!;
    queue.shift();
    vars.set('start', start);
    if (start === n) {
      answer = true;
      if (live()) {
        letters.range(null);
        reach.pointer('start', start).mark(start, 'found');
        yield v.frame(16, `start = ${n} is the end of the string: some sequence of words covers all of it. Return true.`);
      }
      break;
    }
    const last = Math.min(n, start + maxLen);
    if (live()) {
      letters.range(start, n - 1);
      reach.pointer('start', start).pointer('end', null).mark(start, 'active');
      vars.set('end', '—').set('piece', '—');
      yield v.frame(14, `Take start = ${start}: a split reaches this cut point. Try every end from ${start + 1} to ${last}.`);
    }
    for (let end = start + 1; end <= last; end++) {
      const piece = s.slice(start, end);
      vars.set('end', end);
      if (seen[end]) {
        if (live()) {
          letters.range(start, end - 1);
          reach.pointer('start', start).pointer('end', end).mark(end, 'compare');
          vars.set('piece', '—');
          yield v.frame(19, `Cut point ${end} is already seen, so skip it without even building the substring.`);
        }
        continue;
      }
      lookups++;
      vars.set('lookups', lookups).set('piece', piece);
      if (words.has(piece)) {
        seen[end] = true;
        pending.push(end);
        queue.push(end);
        reach.set(end, 'T').keep(end, 'found');
        if (live()) {
          letters.range(start, end - 1).mark(Array.from({ length: end - start }, (_, j) => start + j), 'found');
          reach.pointer('start', start).pointer('end', end).mark(end, 'found');
          dict.mark(piece, 'found');
          queue.mark(queue.length - 1, 'found');
          yield v.frame(21, `"${piece}" is a word, so cut point ${end} is reachable too. Mark it seen and queue it.`);
        }
      } else if (live()) {
        letters.range(start, end - 1);
        reach.pointer('start', start).pointer('end', end).mark(end, 'active');
        yield v.frame(19, `"${piece}" is not in the dictionary.`);
      }
    }
  }

  letters.range(null);
  reach.pointer('start', null).pointer('end', null);
  vars.set('lookups', lookups).mark('lookups', 'active');
  const skipped = budget < 0 ? 'The animation skipped the later steps, but the counters are exact. ' : '';
  if (answer) {
    yield v.frame(
      16,
      `${skipped}Return true after ${lookups} dictionary lookup${lookups === 1 ? '' : 's'}. Each cut point is queued at most once and tries at most ${maxLen} ends, the same O(n · L²) work as the table, plus a queue and a seen array.`,
    );
  } else {
    yield v.frame(
      25,
      `${skipped}The queue ran dry before reaching cut point ${n}, so no sequence of words covers the string: return false. That took ${lookups} dictionary lookup${lookups === 1 ? '' : 's'}, the same O(n · L²) bound as the table.`,
    );
  }
  return answer;
};

export default trace;
