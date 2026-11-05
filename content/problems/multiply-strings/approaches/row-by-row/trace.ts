import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 2_000_000;
const short = (text: string) => (text.length <= 24 ? text : `${text.slice(0, 10)}…${text.slice(-10)} (${text.length} digits)`);
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const power = (k: number) => (k === 1 ? '10' : `10${String(k).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`);
const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ num1: string; num2: string }> = function* ({ num1, num2 }, v) {
  const m = num1.length;
  const n = num2.length;
  const width = m + n;
  const align = (text: string): (string | null)[] => [
    ...new Array<null>(Math.max(0, width - text.length)).fill(null),
    ...text.split(''),
  ];
  const top = v.array('num1', align(num1), { style: 'chars' });
  const bottom = v.array('num2', align(num2), { style: 'chars' });
  const rowView = v.array('row  (num1 × b, then shifted left)', align(''), { style: 'chars' });
  const totalView = v.array('total', align(''), { style: 'chars' });
  const sumView = v.array('sum  (total + row, built right to left)', align(''), { style: 'chars' });
  const vars = v.vars();
  let budget = Math.min(FRAME_BUDGET, Math.max(200, Math.floor(CELL_BUDGET / (5 * width))));
  const live = () => budget-- > 0;
  let skipped = false;
  const show = () => {
    const ok = live();
    if (!ok) skipped = true;
    return ok;
  };

  if (num1 === '0' || num2 === '0') {
    yield v.frame(
      3,
      `${num1 === '0' ? 'num1' : 'num2'} is 0, so the product is 0. Building rows here would only produce strings like "000".`,
    );
    yield v.frame(4, 'Return "0"');
    return '0';
  }
  yield v.frame(3, 'Neither number is 0, so multiply the long way, exactly as on paper.');

  let total = '0';
  let steps = 0;
  totalView.setAll(align(total));
  vars.set('digit steps', 0);
  yield v.frame(
    7,
    'One row per digit of num2: num1 times that digit, shifted one more place left each time. Each row is added into total as a new string.',
  );

  for (let j = n - 1; j >= 0; j--) {
    const b = num2.charCodeAt(j) - 48;
    const shift = n - 1 - j;
    if (show()) {
      rowView.setAll(align(''));
      bottom.pointer('j', width - n + j).mark(width - n + j, 'active');
      vars.set('b', b);
      yield v.frame(
        9,
        shift === 0
          ? `Row for the last digit of num2, b = ${b}`
          : `Row for b = ${b}, ${plural(shift, 'place')} left of num2's last digit`,
      );
    }

    let carry = 0;
    const built: number[] = [];
    for (let i = m - 1; i >= 0; i--) {
      const a = num1.charCodeAt(i) - 48;
      const before = carry;
      const value = a * b + before;
      built.push(value % 10);
      carry = Math.floor(value / 10);
      steps++;
      if (show()) {
        top.pointer('i', width - m + i).mark(width - m + i, 'active');
        rowView.setAll(align(built.slice().reverse().join(''))).mark(width - built.length, 'active');
        vars.set('carry', carry).set('digit steps', steps);
        yield v.frame(
          22,
          `${a} × ${b}${before > 0 ? ` + carry ${before}` : ''} = ${value}: write ${value % 10}${carry > 0 ? ` and carry ${carry}` : ''}`,
        );
      }
    }
    top.pointer('i', null);
    if (carry > 0) {
      built.push(carry);
      if (show()) {
        rowView.setAll(align(built.slice().reverse().join(''))).mark(width - built.length, 'active');
        vars.set('carry', 0);
        yield v.frame(25, `The last carry, ${carry}, becomes the row's leading digit`);
      }
    }

    const product = built.reverse().join('');
    const row = product + '0'.repeat(shift);
    steps += shift;
    if (show()) {
      rowView.setAll(align(row));
      if (shift > 0) rowView.mark(Array.from({ length: shift }, (_, k) => width - 1 - k), 'muted');
      vars.set('digit steps', steps);
      yield v.frame(
        10,
        shift === 0
          ? `row = ${short(product)}. The ones digit of num2 needs no shift.`
          : `row = ${short(product)} followed by ${plural(shift, 'zero')}, because this b is worth ${power(shift)} times its face value. Building it makes a new string.`,
      );
    }

    const sum: number[] = [];
    let ia = total.length - 1;
    let ib = row.length - 1;
    let addCarry = 0;
    let iteration = 0;
    while (ia >= 0 || ib >= 0 || addCarry > 0) {
      const column = width - 1 - iteration;
      const fromTotal = ia >= 0 ? total.charCodeAt(ia--) - 48 : null;
      const fromRow = ib >= 0 ? row.charCodeAt(ib--) - 48 : null;
      const before = addCarry;
      const digit = before + (fromTotal ?? 0) + (fromRow ?? 0);
      sum.push(digit % 10);
      addCarry = Math.floor(digit / 10);
      steps++;
      iteration++;
      if (iteration <= shift) {
        if (iteration === shift && show()) {
          const columns = Array.from({ length: shift }, (_, k) => width - 1 - k);
          sumView.setAll(align(sum.slice().reverse().join(''))).mark(columns, 'bad');
          rowView.mark(columns, 'muted');
          totalView.mark(columns, 'bad');
          vars.set('digit steps', steps).mark('digit steps', 'bad');
          yield v.frame(
            43,
            shift === 1
              ? "The row ends in a padding zero, so the addition's first step only copies total's last digit. That is wasted work, and it grows by one step with every row."
              : `The row ends in ${shift} padding zeros, so the addition's first ${shift} steps only copy total's last ${shift} digits. That is wasted work, and it grows by one step with every row.`,
          );
        }
        continue;
      }
      if (show()) {
        sumView.setAll(align(sum.slice().reverse().join(''))).mark(column, 'active');
        if (fromTotal !== null) totalView.mark(column, 'compare');
        if (fromRow !== null) rowView.mark(column, 'compare');
        vars.set('carry', addCarry).set('digit steps', steps);
        const parts = [fromTotal, fromRow].filter((x): x is number => x !== null).map(String);
        if (before > 0) parts.push(`carry ${before}`);
        const note =
          parts.length > 1
            ? `${parts.join(' + ')} = ${digit}: write ${digit % 10}${addCarry > 0 ? ` and carry ${addCarry}` : ''}`
            : fromRow !== null
              ? `total has no digit here, so copy the row's ${fromRow}`
              : fromTotal !== null
                ? `row has no digit here, so copy total's ${fromTotal}`
                : `Only the carry ${before} is left: it becomes the leading digit`;
        yield v.frame(43, note);
      }
    }
    const before = total;
    total = sum.reverse().join('');
    if (show()) {
      totalView.setAll(align(total)).mark(
        Array.from({ length: total.length }, (_, k) => width - total.length + k),
        'active',
      );
      sumView.setAll(align(''));
      bottom.keep(width - n + j, 'done');
      vars.set('carry', 0);
      yield v.frame(
        11,
        `total = ${short(before)} + ${short(row)} = ${short(total)}. The addition walked all ${plural(iteration, 'digit')} of the longer string.`,
      );
    }
  }
  bottom.pointer('j', null);
  vars.set('digit steps', steps).mark('digit steps', 'bad');
  totalView.keep(
    Array.from({ length: total.length }, (_, k) => width - total.length + k),
    'found',
  );
  yield v.frame(
    13,
    `${skipped ? 'The animation skipped some steps. ' : ''}Return ${short(total)}, after ${steps} digit steps and a fresh row string and total string for each of the ${plural(n, 'row')}. The digit array does ${m} × ${n} = ${m * n} digit products into one int array.`,
  );
  return total;
};

export default trace;
