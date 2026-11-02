import type { Frame, TraceFn, TreeHandle } from '@viz';

const NULL_MARK = -2147483648;
const LIMIT = 1500;
const tokLabel = (t: number) => (t === NULL_MARK ? '#' : String(t));

const trace: TraceFn<{ root: (number | null)[]; subRoot: (number | null)[] }> = function* (
  { root, subRoot },
  v,
) {
  const big = v.tree('root', root);
  const small = v.tree('subRoot', subRoot);
  const textArr = v.array('text  (preorder of root)', [] as string[]);
  const patArr = v.array('pattern  (preorder of subRoot)', [] as string[]);
  const lpsArr = v.array('lps  (KMP fallback table)', [] as number[]);
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note, label);
    }
  };

  const text: number[] = [];
  const textOwner: (string | null)[] = [];
  const pattern: number[] = [];

  function* ser(
    tree: TreeHandle,
    id: string | null,
    out: number[],
    arr: ReturnType<typeof v.array>,
    owners: (string | null)[] | null,
    who: string,
  ): Generator<Frame, void, void> {
    if (id === null) {
      out.push(NULL_MARK);
      if (owners) owners.push(null);
      arr.push('#').mark(out.length - 1, 'active');
      yield* emit(14, `${who}: null child → append # marker`);
      return;
    }
    const val = tree.value(id) as number;
    out.push(val);
    if (owners) owners.push(id);
    arr.push(String(val)).mark(out.length - 1, 'active');
    tree.pointer('node', id).mark(id, 'active');
    yield* emit(17, `${who}: append node ${val}`);
    yield* ser(tree, tree.left(id), out, arr, owners, who);
    yield* ser(tree, tree.right(id), out, arr, owners, who);
  }

  yield* emit(
    7,
    'Step 1: serialize root in preorder with # for every missing child so every complete subtree becomes a contiguous slice',
  );
  yield* ser(big, big.root, text, textArr, textOwner, 'root');
  big.pointer('node', null);

  yield* emit(8, 'Step 2: serialize subRoot with the same preorder + # rule');
  yield* ser(small, small.root, pattern, patArr, null, 'subRoot');
  small.pointer('node', null);

  yield* emit(
    9,
    `With # markers on leaves, subRoot is an exact subtree of root iff pattern (${pattern.length} tokens) occurs inside text (${text.length} tokens)`,
    'insight',
  );

  const m = pattern.length;
  const lps = new Array<number>(m).fill(0);
  lpsArr.setAll([...lps]);
  for (let i = 1, len = 0; i < m; ) {
    if (pattern[i] === pattern[len]) {
      len++;
      lps[i] = len;
      lpsArr.set(i, len).mark(i, 'active');
      patArr.mark(i, 'active').mark(len - 1, 'compare');
      yield* emit(26, `LPS: pattern[${i}] (${tokLabel(pattern[i])}) == pattern[${len - 1}] → lps[${i}] = ${len}`);
      i++;
    } else if (len > 0) {
      len = lps[len - 1];
      vars.set('len', len);
      yield* emit(28, `LPS mismatch: fall back len = ${len}`);
    } else {
      lps[i] = 0;
      lpsArr.set(i, 0).mark(i, 'muted');
      i++;
    }
  }

  let steps = 0;
  vars.set('KMP steps', 0);
  for (let i = 0, j = 0; i < text.length; ) {
    steps++;
    textArr.pointer('i', i);
    patArr.pointer('j', j);
    vars.set('i', i).set('j', j).set('KMP steps', steps);

    if (text[i] === pattern[j]) {
      textArr.mark(i, 'found').range(i - j, i);
      patArr.mark(j, 'found');
      const nodeId = textOwner[i];
      if (nodeId) big.mark(nodeId, 'active');
      i++;
      j++;
      yield* emit(
        36,
        `Match ${tokLabel(text[i - 1])}: matched ${j} / ${m} tokens`,
      );
      if (j === m) {
        const start = i - m;
        for (let k = start; k < i; k++) {
          textArr.keep(k, 'found');
          const id = textOwner[k];
          if (id) big.keep(id, 'found');
        }
        for (let k = 0; k < m; k++) patArr.keep(k, 'found');
        small.keep([...small.ids], 'found');
        yield v.frame(39, `j == ${m}: full pattern matched at text[${start}..${i - 1}] in O(n + m) time → return true`);
        return true;
      }
    } else if (j > 0) {
      textArr.mark(i, 'bad').range(null);
      patArr.mark(j, 'bad');
      const nextJ = lps[j - 1];
      yield* emit(
        41,
        `Mismatch (${tokLabel(text[i])} ≠ ${tokLabel(pattern[j])}): jump j from ${j} to lps[${j - 1}] = ${nextJ} without backing up i`,
      );
      j = nextJ;
    } else {
      textArr.mark(i, 'muted').range(null);
      yield* emit(43, `text[${i}] (${tokLabel(text[i])}) ≠ pattern[0] (${tokLabel(pattern[0])}): advance i`);
      i++;
    }
  }

  textArr.pointer('i', null).range(null);
  patArr.pointer('j', null);
  yield v.frame(46, `Scanned all ${text.length} tokens in ${steps} linear KMP steps with no full match → return false`);
  return false;
};

export default trace;
