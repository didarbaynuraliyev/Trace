import type { ArrayHandle, Frame, MapHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

interface Input {
  ops: string[];
  args: number[][];
}

interface Entry {
  time: number;
  id: number;
  user: number;
  idx: number;
}

interface Ctx {
  v: Viz;
  vars: VarsHandle;
  tweetsView: MapHandle;
  followView: MapHandle;
  tree: TreeHandle;
  feedView: ArrayHandle;
  tweets: Map<number, [number, number][]>;
  following: Map<number, Set<number>>;
  heap: Entry[];
  state: { labelled: boolean };
}

const node = (i: number) => `t${i}`;
const tag = (e: Entry) => `${e.id} (time ${e.time})`;

const trace: TraceFn<Input> = function* ({ ops, args }, v) {
  const calls = v.queue('calls still to run');
  ops.forEach((op, i) => calls.push(i === 0 ? 'Twitter()' : `${op}(${args[i].join(', ')})`));
  const vars = v.vars();
  const ctx: Ctx = {
    v,
    vars,
    tweetsView: v.map('tweets  (user → tweetId@time, oldest first)'),
    followView: v.map('following  (user → followees)'),
    tree: v.tree('max-heap by time  (one candidate per user)'),
    feedView: v.array('feed', []),
    tweets: new Map(),
    following: new Map(),
    heap: [],
    state: { labelled: false },
  };
  const out: (number[] | null)[] = [null];
  let clock = 0;

  vars.set('call', String(calls.shift())).set('clock', clock);
  yield v.frame(7, 'Each tweet will be stamped with a global clock, so tweets from different users can be compared by age.');

  for (let i = 1; i < ops.length; i++) {
    vars.set('call', String(calls.shift())).mark('call', 'active');
    const [a, b] = args[i];
    if (ops[i] === 'postTweet') {
      const list = ctx.tweets.get(a) ?? [];
      list.push([clock, b]);
      ctx.tweets.set(a, list);
      ctx.tweetsView.set(a, list.map(([t, id]) => `${id}@${t}`)).mark(a, 'active');
      yield v.frame(10, `User ${a} posts ${b} at time ${clock}. Appending keeps each user's list sorted from oldest to newest.`);
      clock++;
      vars.set('clock', clock);
      out.push(null);
    } else if (ops[i] === 'follow') {
      yield* follow(ctx, a, b);
      out.push(null);
    } else if (ops[i] === 'unfollow') {
      yield* unfollow(ctx, a, b);
      out.push(null);
    } else {
      out.push(yield* feed(ctx, a));
    }
  }
  return out;
};

function* follow(c: Ctx, a: number, b: number): Generator<Frame, void, void> {
  if (a === b) {
    yield c.v.frame(38, `Following yourself has no effect: user ${a}'s own tweets are always in their feed`);
    return;
  }
  const set = c.following.get(a) ?? new Set<number>();
  const already = set.has(b);
  set.add(b);
  c.following.set(a, set);
  c.followView.set(a, [...set].sort((x, y) => x - y)).mark(a, 'active');
  yield c.v.frame(39, already ? `User ${a} already follows ${b}; the set ignores the duplicate` : `User ${a} now follows ${b}`);
}

function* unfollow(c: Ctx, a: number, b: number): Generator<Frame, void, void> {
  const set = c.following.get(a);
  if (!set) {
    yield c.v.frame(45, `User ${a} follows nobody, so there is nothing to remove`);
    return;
  }
  const had = set.has(b);
  set.delete(b);
  c.followView.set(a, [...set].sort((x, y) => x - y)).mark(a, had ? 'active' : 'muted');
  yield c.v.frame(46, had ? `User ${a} stops following ${b}` : `User ${a} does not follow ${b}, so nothing changes`);
}

function* feed(c: Ctx, user: number): Generator<Frame, number[], void> {
  const { v, tree, feedView, tweetsView, followView, heap } = c;
  heap.length = 0;
  tree.setLevelOrder([]);
  feedView.setAll([]);
  const others = [...(c.following.get(user) ?? [])].sort((x, y) => x - y);
  const sources = [...new Set([...others, user])].sort((x, y) => x - y);
  if (c.following.has(user)) followView.mark(user, 'active');
  c.vars.set('sources', sources);
  yield v.frame(
    15,
    others.length ? `User ${user} reads their own tweets plus those of user${others.length === 1 ? '' : 's'} ${others.join(', ')}` : `User ${user} follows nobody, so only their own tweets count`,
  );

  for (const source of sources) {
    const own = c.tweets.get(source) ?? [];
    if (!own.length) {
      yield v.frame(19, `User ${source} has not tweeted, so they add no candidate`);
      continue;
    }
    const last = own.length - 1;
    const entry = { time: own[last][0], id: own[last][1], user: source, idx: last };
    tweetsView.mark(source, 'active');
    yield* push(c, entry, 21, `User ${source}'s newest tweet ${tag(entry)} is the only one of theirs that could come first, so it becomes their candidate`);
  }
  yield v.frame(
    24,
    heap.length > 1
      ? `${heap.length} candidates. The newest unread tweet overall must be one of them.`
      : heap.length === 1
        ? `Just one candidate, so the feed reads that user's tweets from newest to oldest`
        : 'No candidates, so the feed stays empty',
  );

  const result: number[] = [];
  let explained = false;
  while (heap.length && result.length < 10) {
    const top = heap[0];
    tree.mark(node(0), 'found');
    const note =
      heap.length === 1
        ? `${tag(top)} is the only candidate left, so it comes next`
        : explained
          ? `The root ${tag(top)} is the newest candidate, so it comes next`
          : `The root ${tag(top)} is newer than every other candidate, and each candidate is the newest unread tweet of its user, so it comes next`;
    explained ||= heap.length > 1;
    yield v.frame(26, note);
    yield* pop(c);
    result.push(top.id);
    feedView.push(top.id).keep(result.length - 1, 'found');
    yield v.frame(27, `feed = [${result.join(', ')}]`);
    const next = top.idx - 1;
    if (next >= 0) {
      const [time, id] = c.tweets.get(top.user)![next];
      const older = { time, id, user: top.user, idx: next };
      tweetsView.mark(top.user, 'active');
      const insight = !c.state.labelled;
      c.state.labelled = true;
      yield* push(
        c,
        older,
        31,
        insight
          ? `User ${top.user}'s next older tweet ${tag(older)} takes the empty seat. Only one tweet per user has to compete at a time.`
          : `User ${top.user}'s next older tweet ${tag(older)} becomes their candidate`,
        insight ? 'insight' : undefined,
      );
    } else {
      yield v.frame(29, `User ${top.user} has no older tweets, so they drop out`);
    }
  }
  if (result.length) {
    yield v.frame(25, result.length === 10 && heap.length ? '10 tweets collected, so stop even though older tweets remain' : result.length === 10 ? '10 tweets collected' : 'No candidates left');
  }
  yield v.frame(34, result.length ? `Return [${result.join(', ')}], newest first` : 'Return an empty feed');
  heap.length = 0;
  tree.setLevelOrder([]);
  return result;
}

function* push(c: Ctx, entry: Entry, line: number, note: string, label?: string): Generator<Frame, void, void> {
  const { heap, tree, v } = c;
  heap.push(entry);
  draw(c);
  tree.mark(node(heap.length - 1), 'active');
  yield v.frame(line, note, label);
  let i = heap.length - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    tree.mark(node(i), 'active').mark(node(parent), 'compare');
    if (heap[parent].time >= heap[i].time) {
      yield v.frame(line, `${tag(heap[i])} is older than its parent ${tag(heap[parent])}, so it stays below`);
      return;
    }
    yield v.frame(line, `${tag(heap[i])} is newer than its parent ${tag(heap[parent])}: newer tweets sit higher, so swap them`);
    [heap[i], heap[parent]] = [heap[parent], heap[i]];
    draw(c);
    i = parent;
  }
  if (heap.length > 1) {
    tree.mark(node(0), 'active');
    yield v.frame(line, `${tag(heap[0])} is now the newest candidate, at the root`);
  }
}

function* pop(c: Ctx): Generator<Frame, void, void> {
  const { heap, tree, v } = c;
  const last = heap.pop()!;
  if (heap.length === 0) {
    draw(c);
    return;
  }
  heap[0] = last;
  draw(c);
  tree.mark(node(0), 'active');
  if (heap.length === 1) return;
  yield v.frame(26, `Move the last candidate ${tag(last)} to the root and let it sink`);
  let i = 0;
  for (;;) {
    const left = 2 * i + 1;
    const right = left + 1;
    if (left >= heap.length) break;
    const child = right < heap.length && heap[right].time > heap[left].time ? right : left;
    tree.mark(node(i), 'active').mark(node(child), 'compare');
    if (heap[i].time >= heap[child].time) {
      yield v.frame(26, `${tag(heap[i])} is newer than its newest child ${tag(heap[child])}: the heap is in order again`);
      return;
    }
    yield v.frame(26, `${tag(heap[i])} is older than its child ${tag(heap[child])}, so swap them`);
    [heap[i], heap[child]] = [heap[child], heap[i]];
    draw(c);
    i = child;
  }
  tree.mark(node(i), 'active');
  yield v.frame(26, `${tag(heap[i])} has reached the bottom: the heap is in order again`);
}

function draw(c: Ctx) {
  c.tree.setLevelOrder(c.heap.map((e) => e.id));
}

export default trace;
