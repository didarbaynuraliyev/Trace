import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

interface Input {
  ops: string[];
  args: number[][];
}

const trace: TraceFn<Input> = function* ({ ops, args }, v) {
  const calls = v.queue('calls');
  ops.forEach((op, i) => calls.push(i === 0 ? 'Twitter()' : `${op}(${args[i].join(', ')})`));
  const log = v.array('allTweets  (global log, user:tweet)', [] as string[]);
  const followView = v.map('following  (user → followees)');
  const feedView = v.array('feed', [] as number[]);
  const vars = v.vars();

  const allTweets: [number, number][] = [];
  const following = new Map<number, Set<number>>();
  const out: (number[] | null)[] = [null];
  let scanned = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('op', String(calls.shift())).set('tweets scanned', 0);
  yield* emit(6, 'Store every tweet from every user in one global chronological list allTweets');

  for (let idx = 1; idx < ops.length; idx++) {
    const op = ops[idx];
    const [a, b] = args[idx];
    vars.set('op', String(calls.shift())).mark('op', 'active');

    if (op === 'postTweet') {
      allTweets.push([a, b]);
      log.push(`${a}:${b}`).mark(log.length - 1, 'active');
      out.push(null);
      yield* emit(10, `Append user ${a}'s tweet ${b} to global allTweets (size = ${allTweets.length})`);
    } else if (op === 'follow') {
      if (a !== b) {
        const set = following.get(a) ?? new Set<number>();
        set.add(b);
        following.set(a, set);
        followView.set(a, [...set].sort((x, y) => x - y)).mark(a, 'active');
        yield* emit(27, `User ${a} follows user ${b}`);
      } else {
        yield* emit(26, `User ${a} following self is a no-op`);
      }
      out.push(null);
    } else if (op === 'unfollow') {
      const set = following.get(a);
      if (set) {
        set.delete(b);
        followView.set(a, [...set].sort((x, y) => x - y)).mark(a, 'active');
      }
      yield* emit(34, `User ${a} unfollows user ${b}`);
      out.push(null);
    } else {
      const allowed = following.get(a) ?? new Set<number>();
      const feed: number[] = [];
      feedView.setAll([]);

      for (let i = allTweets.length - 1; i >= 0 && feed.length < 10; i--) {
        scanned++;
        vars.set('tweets scanned', scanned);
        const [author, tweetId] = allTweets[i];
        log.pointer('i', i);
        if (author === a || allowed.has(author)) {
          feed.push(tweetId);
          feedView.push(tweetId).mark(feedView.length - 1, 'found');
          log.mark(i, 'found');
          yield* emit(19, `allTweets[${i}] (${author}:${tweetId}) matches → add ${tweetId} to feed (${feed.length}/10)`);
        } else {
          vars.mark('tweets scanned', 'bad');
          log.mark(i, 'bad');
          yield* emit(18, `allTweets[${i}] (${author}:${tweetId}) is from unfollowed user ${author} → wasted scan`);
        }
      }
      log.pointer('i', null);
      if (allTweets.length === 0) {
        yield* emit(22, `allTweets is empty → feed for user ${a} is []`);
      }
      out.push(feed);
    }
  }

  yield v.frame(22, `Completed all calls (${scanned} global-log entries scanned across getNewsFeed calls)`);
  return out;
};

export default trace;
