import type { TraceFn } from '@viz';

const LIST_ROW = 1;
const LIFT_ROW = 0;

const trace: TraceFn<{ ops: string[]; args: number[][] }> = function* ({ ops, args }, v) {
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? `new(${args[0][0]})` : `${op}(${args[i].join(', ')})`)));
  const list = v.linked('recency list  (least recent on the left, most recent on the right)');
  const map = v.map('map  (key → node)');
  const vars = v.vars();
  const capacity = args[0][0];
  const keyOf = new Map<string, number>();
  const valueOf = new Map<string, number>();
  const nodeOf = new Map<number, string>();
  const order: string[] = [];
  const out: (number | null)[] = [null];
  const label = (id: string) => `${keyOf.get(id)}:${valueOf.get(id)}`;

  const head = list.add('head', { row: LIST_ROW, col: 0 });
  const tail = list.add('tail', { row: LIST_ROW, col: 1 });
  list.setNext(head, tail).setPrev(tail, head);

  let tailCol = 1;
  const layout = () => {
    order.forEach((id, i) => list.move(id, { row: LIST_ROW, col: i + 1 }));
    tailCol = order.length + 1;
    list.move(tail, { row: LIST_ROW, col: tailCol });
    list.pointer('oldest', order[0] ?? null).pointer('newest', order[order.length - 1] ?? null);
  };
  const unlink = (id: string) => {
    const before = list.prev(id) as string;
    const after = list.next(id) as string;
    list.setNext(before, after).setPrev(after, before).move(id, { row: LIFT_ROW });
    order.splice(order.indexOf(id), 1);
  };
  const append = (id: string) => {
    const last = list.prev(tail) as string;
    list.setPrev(id, last).setNext(id, tail).setNext(last, id).setPrev(tail, id);
    order.push(id);
    layout();
  };
  const size = () => vars.set('size', `${order.length} / ${capacity}`);

  calls.pointer('op', 0).keep(0, 'done');
  size();
  yield v.frame(22, `An empty cache with room for ${capacity}. head and tail are dummy nodes, so every real node always has a neighbour on both sides.`);

  let labelled = false;
  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    const key = args[i][0];
    const id = nodeOf.get(key);
    if (ops[i] === 'get') {
      if (id === undefined) {
        calls.mark(i, 'bad');
        vars.set('last get', -1).mark('last get', 'bad');
        out.push(-1);
        yield v.frame(28, `get(${key}): key ${key} is not in the map, so return -1`);
        calls.keep(i, 'done');
        continue;
      }
      map.mark(key, 'found');
      list.pointer('node', id).mark(id, 'active');
      yield v.frame(26, `get(${key}): the map points straight at node ${label(id)}, no scanning`);
      yield* moveToRecent(id, 'was just read');
      list.pointer('node', null).mark(id, 'found');
      vars.set('last get', valueOf.get(id) as number).mark('last get', 'found');
      out.push(valueOf.get(id) as number);
      yield v.frame(32, `Return ${valueOf.get(id)}`);
    } else {
      const value = args[i][1];
      out.push(null);
      if (id !== undefined) {
        map.mark(key, 'found');
        list.pointer('node', id).mark(id, 'active');
        yield v.frame(36, `put(${key}, ${value}): key ${key} is already cached`);
        const old = valueOf.get(id);
        valueOf.set(id, value);
        list.setValue(id, label(id)).mark(id, 'active');
        map.set(key, label(id)).mark(key, 'active');
        yield v.frame(38, `Overwrite its value, ${old} → ${value}. Writing counts as a use too.`);
        yield* moveToRecent(id, 'was just written');
        list.pointer('node', null);
      } else {
        yield v.frame(36, `put(${key}, ${value}): key ${key} is new`);
        if (order.length === capacity) {
          const oldest = order[0];
          list.mark(oldest, 'bad');
          map.mark(keyOf.get(oldest) as number, 'bad');
          const insight = !labelled;
          labelled = true;
          yield v.frame(
            44,
            `The cache is full. The least recently used entry is always the first node after head: ${label(oldest)}`,
            insight ? 'insight' : undefined,
          );
          unlink(oldest);
          list.keep(oldest, 'bad').pointer('oldest', null);
          yield v.frame(55, `Unlink ${label(oldest)}: head and its old right neighbour now point at each other`);
          const gone = keyOf.get(oldest) as number;
          map.delete(gone);
          nodeOf.delete(gone);
          list.remove(oldest);
          size();
          yield v.frame(46, `Delete key ${gone} from the map too. This is why every node remembers its own key.`);
        }
        const node = list.add('', { row: LIFT_ROW, col: tailCol });
        keyOf.set(node, key);
        valueOf.set(node, value);
        nodeOf.set(key, node);
        list.setValue(node, label(node)).pointer('node', node).mark(node, 'active');
        map.set(key, label(node)).mark(key, 'active');
        yield v.frame(49, `Create node ${label(node)} and map key ${key} to it`);
        append(node);
        list.pointer('node', null).mark(node, 'found');
        size();
        yield v.frame(62, `Attach ${label(node)} just before tail, the most recent end`);
      }
    }
    calls.keep(i, 'done');
  }
  return out;

  function* moveToRecent(id: string, why: string) {
    const already = order[order.length - 1] === id;
    unlink(id);
    list.mark(id, 'active');
    yield v.frame(
      55,
      already
        ? `${label(id)} is already the most recent, but it still takes the same two steps: unlink, then append`
        : `${label(id)} ${why}, so it leaves its spot: its two neighbours now point at each other`,
    );
    append(id);
    list.mark(id, 'found');
    yield v.frame(62, `Re-attach ${label(id)} just before tail: it is now the most recently used`);
  }
};

export default trace;
