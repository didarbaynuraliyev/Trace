import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const trace: TraceFn<{ num1: string; num2: string }> = function* ({ num1, num2 }, v) {
  const m = num1.length;
  const n = num2.length;
  const top = v.array('num1', num1.split(''), { style: 'chars' });
  const bottom = v.array('num2', num2.split(''), { style: 'chars' });
  const product = new Array<number>(m + n).fill(0);
  const cells = v.array('product  (digit i·j lands at i + j and i + j + 1)', product);
  const vars = v.vars();
  let frames = 0;
  const show = () => frames++ < FRAME_BUDGET;

  yield v.frame(
    5,
    `A number with ${m} digit${m === 1 ? '' : 's'} times one with ${n} digit${n === 1 ? '' : 's'} has at most ${m + n} digits, so the product array has ${m + n} slots. Index 0 is the most significant one.`,
  );

  let labelled = false;
  for (let i = m - 1; i >= 0; i--) {
    const a = num1.charCodeAt(i) - 48;
    for (let j = n - 1; j >= 0; j--) {
      const b = num2.charCodeAt(j) - 48;
      const before = product[i + j + 1];
      const total = before + a * b;
      product[i + j + 1] = total % 10;
      product[i + j] += Math.floor(total / 10);
      if (!show()) continue;
      top.pointer('i', i).mark(i, 'active');
      bottom.pointer('j', j).mark(j, 'active');
      cells
        .set(i + j + 1, product[i + j + 1])
        .set(i + j, product[i + j])
        .pointer('i+j', i + j)
        .pointer('i+j+1', i + j + 1)
        .mark(i + j + 1, 'found')
        .mark(i + j, 'compare');
      vars.set('a × b', `${a} × ${b} = ${a * b}`).set('total', total);
      const insight: boolean = !labelled && i < m - 1;
      labelled ||= insight;
      const carry = Math.floor(total / 10);
      const sum = before > 0 ? `${a} × ${b} = ${a * b}, plus the ${before} already at ${i + j + 1}, is ${total}` : `${a} × ${b} = ${total}`;
      const note = insight
        ? `The next digit of num1 starts one place further left: ${a} × ${b} lands at positions ${i + j} and ${i + j + 1}. This is the shifted row of long multiplication, added in place instead of written out. ${sum}.`
        : `${sum}: keep ${total % 10} at position ${i + j + 1}${carry > 0 ? ` and add the carry ${carry} to position ${i + j}` : ''}`;
      yield v.frame(carry > 0 ? 12 : 11, note, insight ? 'insight' : undefined);
    }
  }
  top.pointer('i', null);
  bottom.pointer('j', null);
  cells.pointer('i+j', null).pointer('i+j+1', null);
  cells.setAll(product);
  yield v.frame(15, `Every digit pair has been multiplied and every carry pushed left. Now read the array, skipping leading zeros.`);

  const out = v.array('result', [], { style: 'chars' });
  const result: number[] = [];
  for (let k = 0; k < product.length; k++) {
    const digit = product[k];
    cells.pointer('k', k);
    if (result.length === 0 && digit === 0) {
      cells.keep(k, 'muted');
      if (show()) yield v.frame(18, `A leading 0 at position ${k}: skip it`);
      continue;
    }
    result.push(digit);
    out.push(String(digit)).mark(out.length - 1, 'found');
    cells.keep(k, 'done');
    if (show()) yield v.frame(20, `Append ${digit}`);
  }
  cells.pointer('k', null);
  const answer = result.length === 0 ? '0' : result.join('');
  if (result.length === 0) out.push('0').mark(0, 'found');
  yield v.frame(22, result.length === 0 ? 'Every slot was 0, so the product is zero: return "0"' : `${num1} × ${num2} = ${answer}`);
  return answer;
};

export default trace;
