import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const pathArr = v.array('path  (ancestors above node)', []);
  const calls = v.stack('call stack');
  const vars = v.vars();

  let checks = 0;
  let goodSoFar = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('good so far', 0).set('path scans', 0);
  const path: number[] = [];

  function* dfs(id: string | null): Generator<Frame, number, void> {
    if (id === null) return 0;

    const val = tree.value(id) as number;
    calls.push(`dfs(${val})`).mark(calls.length - 1, 'active');
    tree.pointer('node', id).mark(id, 'active');

    let good = true;
    if (path.length === 0) {
      yield* emit(11, `At root ${val}: path is empty, so ${val} is automatically good`);
    } else {
      for (let i = 0; i < path.length; i++) {
        checks++;
        const anc = path[i];
        const beat = anc > val;
        if (beat) good = false;
        pathArr.pointer('i', i).mark(i, beat ? 'bad' : 'compare');
        vars.set('path scans', checks).mark('path scans', i > 0 || !good ? 'bad' : 'active');
        tree.mark(id, good ? 'active' : 'bad');
        yield* emit(
          12,
          beat
            ? `Scan path[${i}] = ${anc} > ${val}: ${val} cannot be good`
            : `Scan path[${i}] = ${anc} ≤ ${val} (rescanning ancestors instead of keeping one max)`,
        );
      }
      pathArr.pointer('i', null);
    }

    if (good) {
      goodSoFar++;
      vars.set('good so far', goodSoFar).mark('good so far', 'found');
      tree.keep(id, 'found').mark(id, 'found');
    } else {
      tree.keep(id, 'muted');
    }

    path.push(val);
    pathArr.push(val).mark(pathArr.length - 1, 'active');
    yield* emit(16, `Push ${val} onto path (${good ? 'counted as good' : 'not good'}) and recurse into children`);

    const left = yield* dfs(tree.left(id));
    const right = yield* dfs(tree.right(id));
    const total = (good ? 1 : 0) + left + right;

    path.pop();
    pathArr.pop();
    tree.pointer('node', id);
    yield* emit(18, `Backtrack from ${val}: pop from path and return subtree count ${total}`);
    calls.pop();
    return total;
  }

  const ans = yield* dfs(tree.root);
  tree.pointer('node', null);
  if (checks > tree.ids.length) vars.mark('path scans', 'bad');
  yield v.frame(
    19,
    `Return ${ans} (${checks} ancestor comparisons across ${tree.ids.length} nodes; ~5·10⁹ on a chain of 10⁵)`,
  );
  return ans;
};

export default trace;
