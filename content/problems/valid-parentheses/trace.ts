import type { TraceFn } from '@viz';

const OPENER_OF: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

const trace: TraceFn<{ s: string }> = function* ({ s }, v) {
  const chars = v.array('s', s.split(''), { style: 'chars' });
  const stack = v.stack('stack  (brackets still open)');
  const open: number[] = [];
  let labelled = false;

  yield v.frame(5, 'Scan left to right. Each opener waits on the stack until its closer arrives, and a closer may only close the newest opener.');

  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    chars.pointer('i', i).mark(i, 'active');

    if (!(c in OPENER_OF)) {
      open.push(i);
      stack.push(`${c}  at ${i}`).mark(open.length - 1, 'active');
      yield v.frame(7, `'${c}' opens a group. Push it: it can only close after everything opened later has closed.`);
      continue;
    }

    if (open.length === 0) {
      chars.keep(i, 'bad');
      yield v.frame(8, `'${c}' is a closer, but the stack is empty: there is no open bracket for it to close.`);
      yield v.frame(9, 'Unbalanced, return false.');
      return false;
    }

    const j = open[open.length - 1];
    const top = s[j];
    const want = OPENER_OF[c];
    chars.mark(j, 'compare');
    stack.mark(open.length - 1, 'compare');
    yield v.frame(8, `'${c}' needs a '${want}'. Only the newest open bracket may match it: the '${top}' at index ${j} on top of the stack.`);

    if (top !== want) {
      chars.keep([j, i], 'bad');
      stack.mark(open.length - 1, 'bad');
      yield v.frame(9, `'${top}' and '${c}' are different kinds. The group opened by '${top}' would cross this one, so return false.`);
      return false;
    }

    open.pop();
    stack.pop();
    chars.keep([j, i], 'found');
    if (open.length > 0) stack.mark(open.length - 1, 'compare');
    const insight: boolean = !labelled && open.length > 0;
    labelled ||= insight;
    const below = open.length > 0 ? ` The older '${s[open[open.length - 1]]}' at index ${open[open.length - 1]} is back on top, still waiting.` : ' Nothing is open now.';
    yield v.frame(8, `'${top}' and '${c}' match, so pop the '${top}'.${below}`, insight ? 'insight' : undefined);
  }

  chars.pointer('i', null);
  if (open.length > 0) {
    chars.keep(open, 'bad');
    open.forEach((_, k) => stack.mark(k, 'bad'));
    yield v.frame(12, `The scan is over but ${open.length} bracket${open.length === 1 ? ' is' : 's are'} still open and will never close, so return false.`, 'aha');
    return false;
  }
  yield v.frame(12, 'The stack is empty: every bracket was closed by its own kind, newest first. Return true.', 'aha');
  return true;
};

export default trace;
