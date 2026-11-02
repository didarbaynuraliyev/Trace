import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const view = v.array('view', []);
  const calls = v.stack('call stack');
  const vars = v.vars();

  const answer: number[] = [];
  let maxStack = 0;
  let frames = 0;

  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('depth', 0).set('view.size()', 0).set('max stack', 0);
  yield* emit(3, 'Start with an empty view; visit right children before left children so each depth sees its rightmost node first');

  function* dfs(id: string | null, depth: number): Generator<Frame, void, void> {
    if (id === null) {
      if (tree.root === null) {
        yield* emit(10, 'root is null: return immediately');
      }
      return;
    }

    const val = tree.value(id) as number;
    calls.push(`dfs(${val}, d=${depth})`).mark(calls.length - 1, 'active');
    if (calls.length > maxStack) {
      maxStack = calls.length;
      vars.set('max stack', maxStack);
    }
    vars.set('depth', depth).set('view.size()', answer.length);
    tree.pointer('node', id).mark(id, 'active');

    if (depth === answer.length) {
      answer.push(val);
      view.push(val).mark(view.length - 1, 'found');
      vars.set('view.size()', answer.length).mark('view.size()', 'found');
      tree.keep(id, 'found').mark(id, 'found');
      yield* emit(13, `depth ${depth} == view.size() (${depth}): ${val} is the first node reached at depth ${depth}, so add it to view`);
    } else {
      tree.keep(id, 'done').mark(id, 'compare');
      yield* emit(
        12,
        `depth ${depth} < view.size() (${answer.length}): depth ${depth} already recorded ${answer[depth]} to the right, so skip ${val}, but still descend for deeper levels`,
      );
    }

    yield* dfs(tree.right(id), depth + 1);
    yield* dfs(tree.left(id), depth + 1);

    calls.pop();
  }

  yield* dfs(tree.root, 0);
  tree.pointer('node', null);
  yield v.frame(5, `Return [${answer.join(', ')}] (peak recursion stack depth: ${maxStack})`);
  return answer;
};

export default trace;
