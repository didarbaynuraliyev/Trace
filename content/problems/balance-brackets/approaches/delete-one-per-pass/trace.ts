import type { ArrayHandle, Frame, TraceFn, VarsHandle, Viz } from '@viz';

interface View {
  chars: ArrayHandle;
  vars: VarsHandle;
}

function* findStray(current: string[], v: Viz, pass: number, tally: { reads: number }, show: View): Generator<Frame, number, void> {
  let open = 0;
  show.vars.set('pass', pass).set('open', 0);
  yield v.frame(13, pass === 1 ? 'Scan from the left with a counter of open brackets.' : `Pass ${pass}: start again from index 0 and re-read everything.`);
  for (let i = 0; i < current.length; i++) {
    const c = current[i];
    tally.reads++;
    show.vars.set('char reads', tally.reads).mark('char reads', pass > 1 ? 'bad' : 'active');
    show.chars.pointer('i', i).mark(i, 'active');
    if (c === '(') {
      open++;
      show.vars.set('open', open);
      yield v.frame(17, `'(' at ${i}: open = ${open}.`);
    } else if (c === ')') {
      if (open === 0) {
        show.chars.mark(i, 'bad');
        yield v.frame(20, `')' at ${i} comes while nothing is open: it is stray. Report it.`);
        return i;
      }
      open--;
      show.vars.set('open', open);
      yield v.frame(22, `')' at ${i} closes an open '(': open = ${open}.`);
    } else {
      yield v.frame(15, `'${c}' is a letter: read it and move on.`);
    }
  }
  show.chars.pointer('i', null);
  if (open > 0) {
    const last = current.lastIndexOf('(');
    show.chars.mark(last, 'bad');
    yield v.frame(25, `The scan ends with ${open} '(' unclosed. Report the last '(' at ${last}.`);
    return last;
  }
  yield v.frame(25, 'The scan ends with nothing open and no stray bracket: report -1.');
  return -1;
}

const trace: TraceFn<{ text: string }> = function* ({ text }, v) {
  const chars = v.array('current', text.split(''), { style: 'chars' });
  const vars = v.vars();
  const current = text.split('');
  const tally = { reads: 0 };
  let pass = 1;
  vars.set('pass', 1).set('open', 0).set('char reads', 0);
  yield v.frame(3, 'Copy the text. Each pass finds one stray bracket, deletes it, and starts over.');

  let stray = yield* findStray(current, v, pass, tally, { chars, vars });
  while (stray >= 0) {
    const gone = current[stray];
    current.splice(stray, 1);
    chars.setAll(current).pointer('i', null);
    const shifted = current.length - stray;
    yield v.frame(6, `Delete '${gone}' at ${stray}. ${shifted === 1 ? '1 character shifts' : `${shifted} characters shift`} left, and everything learned in this pass is thrown away.`);
    pass++;
    stray = yield* findStray(current, v, pass, tally, { chars, vars });
  }

  const answer = current.join('');
  yield v.frame(9, `Return "${answer}" after ${pass} passes and ${tally.reads} character reads for a text of ${text.length}.`, 'aha');
  return answer;
};

export default trace;
