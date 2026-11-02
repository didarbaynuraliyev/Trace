import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ root: (number | null)[] }> = function* ({ root }, v) {
  const tree = v.tree('tree', root);
  const levels = v.map('levels  (depth → list)');
  const stack = v.stack('call stack');
  const vars = v.vars();

  let maxStack = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  const result: number[][] = [];
  vars.set('max stack depth', 0);

  function* dfs(id: string | null, depth: number): Generator<Frame, void, void> {
    if (id === null) return;
    const curStack = stack.length + 1;
    if (curStack > maxStack) maxStack = curStack;
    const val = tree.value(id) as number;
    stack.push(`dfs(${val}, d=${depth})`).mark(stack.length - 1, 'active');
    tree.pointer('node', id).mark(id, 'active').keep(id, 'done');
    vars.set('depth', depth).set('max stack depth', maxStack);

    if (depth === result.length) {
      result.push([]);
      levels.set(depth, []);
      yield* emit(13, `First visit to depth ${depth}: create levels[${depth}]`);
    }
    result[depth].push(val);
    levels.set(depth, [...result[depth]]).mark(depth, 'active');
    yield* emit(15, `Append ${val} to levels[${depth}] → [${result[depth].join(', ')}]`);

    yield* dfs(tree.left(id), depth + 1);
    yield* dfs(tree.right(id), depth + 1);
    stack.pop();
  }

  yield* emit(4, 'Run preorder DFS passing depth down; visiting left before right preserves level order inside each list');
  yield* dfs(tree.root, 0);
  tree.pointer('node', null);
  yield v.frame(5, `Return ${result.length} level${result.length === 1 ? '' : 's'} (peak call-stack depth ${maxStack})`);
  return result;
};

export default trace;
