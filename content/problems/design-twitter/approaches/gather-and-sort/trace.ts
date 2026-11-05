import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

interface Input {
  ops: string[];
  args: number[][];
}

const trace: TraceFn<Input> = function* ({ ops, args }, v) {
  const calls = v.queue('calls');
  ops.forEach((op, i) => calls.push(i === 0 ? 'Twitter()' : `${op}(${args[i].join(', ')})`));
  const tweetsView = v.map('tweets  (user → id@time)');
  const followView = v.map('following  (user → followees)');
  const mergedView = v.array('merged  (all followed tweets copied & sorted)', [] as string[]);
  const feedView = v.array('feed', [] as number[]);
  const vars = v.vars();

  let clock = 0;
  const tweets = new Map<number, [number, number][]>();
  const following = new Map<number, Set<number>>();
  const out: (number[] | null)[] = [null];
  let totalCopied = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('op', String(calls.shift())).set('tweets copied & sorted', 0);
  yield* emit(7, 'Keep per-user tweet lists with timestamps, but copy and sort full histories on every getNewsFeed');

  for (let idx = 1; idx < ops.length; idx++) {
    const op = ops[idx];
    const [a, b] = args[idx];
    vars.set('op', String(calls.shift())).mark('op', 'active');

    if (op === 'postTweet') {
      const list = tweets.get(a) ?? [];
      list.push([clock, b]);
      tweets.set(a, list);
      tweetsView.set(a, list.map(([t, id]) => `${id}@${t}`)).mark(a, 'active');
      clock++;
      out.push(null);
      yield* emit(11, `User ${a} posts tweet ${b} at clock ${clock - 1}`);
    } else if (op === 'follow') {
      if (a !== b) {
        const set = following.get(a) ?? new Set<number>();
        set.add(b);
        following.set(a, set);
        followView.set(a, [...set].sort((x, y) => x - y)).mark(a, 'active');
        yield* emit(31, `User ${a} follows user ${b}`);
      } else {
        yield* emit(30, `User ${a} following self is ignored`);
      }
      out.push(null);
    } else if (op === 'unfollow') {
      const set = following.get(a);
      if (set) {
        set.delete(b);
        followView.set(a, [...set].sort((x, y) => x - y)).mark(a, 'active');
      }
      yield* emit(38, `User ${a} unfollows user ${b}`);
      out.push(null);
    } else {
      const sources = [...new Set([...(following.get(a) ?? []), a])].sort((x, y) => x - y);
      const merged: [number, number][] = [];
      for (const s of sources) {
        const own = tweets.get(s) ?? [];
        for (const item of own) merged.push(item);
      }
      totalCopied += merged.length;
      vars
        .set('tweets copied & sorted', totalCopied)
        .mark('tweets copied & sorted', merged.length > 10 ? 'bad' : 'active');
      mergedView.setAll(merged.map(([t, id]) => `${id}@${t}`));
      yield* emit(19, `Gather all ${merged.length} tweet${merged.length === 1 ? '' : 's'} from [${sources.join(', ')}] into merged`);

      merged.sort((x, y) => y[0] - x[0]);
      mergedView.setAll(merged.map(([t, id]) => `${id}@${t}`));
      for (let k = 10; k < merged.length; k++) mergedView.mark(k, 'bad');
      yield* emit(
        21,
        merged.length > 10
          ? `Sort all ${merged.length} tweets by time descending, even though ${merged.length - 10} older ones are discarded`
          : `Sort ${merged.length} tweet${merged.length === 1 ? '' : 's'} newest first`,
      );

      const feed = merged.slice(0, 10).map(([, id]) => id);
      feedView.setAll(feed);
      for (let k = 0; k < feed.length; k++) feedView.mark(k, 'found');
      yield* emit(26, `Return top ${feed.length}: [${feed.join(', ')}]`);
      out.push(feed);
    }
  }

  return out;
};

export default trace;
