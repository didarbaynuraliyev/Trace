import type { GraphHandle, LinkedHandle, TreeHandle } from './api';
import type { GraphItem, LinkedItem, LinkedNode, Mark, Scalar, TreeItem, TreeNodeData } from './types';

type MarkTable = Partial<Record<string, Mark>>;

function setMark(table: MarkTable, key: string, mark: Mark | null) {
  if (mark === null) delete table[key];
  else table[key] = mark;
}

const ids = <T,>(value: T | readonly T[]): readonly T[] => (Array.isArray(value) ? (value as readonly T[]) : [value as T]);

function setPointer(pointers: Record<string, string>, name: string, id: string | null) {
  if (id === null) delete pointers[name];
  else pointers[name] = id;
}

export function linkedHandle(item: LinkedItem): LinkedHandle {
  let counter = 0;
  const node = (id: string): LinkedNode => {
    const found = item.nodes.find((n) => n.id === id);
    if (!found) throw new Error(`Unknown list node ${id}`);
    return found;
  };
  const freeCol = (row: number) => Math.max(-1, ...item.nodes.filter((n) => n.row === row).map((n) => n.col)) + 1;
  const h: LinkedHandle = {
    get ids() { return item.nodes.map((n) => n.id); },
    add(value, at) {
      const id = `n${counter++}`;
      const row = at?.row ?? 0;
      item.nodes.push({ id, value, row, col: at?.col ?? freeCol(row) });
      item.next[id] = null;
      return id;
    },
    chain(values, row = 0) {
      const created = values.map((v) => h.add(v, { row }));
      created.forEach((id, i) => (item.next[id] = created[i + 1] ?? null));
      return created;
    },
    value: (id) => node(id).value,
    setValue(id, value) { node(id).value = value; return h; },
    next: (id) => (node(id), item.next[id] ?? null),
    setNext(id, next) { node(id); item.next[id] = next; return h; },
    prev: (id) => (node(id), item.prev[id] ?? null),
    setPrev(id, prev) { node(id); item.prev[id] = prev; return h; },
    random: (id) => (node(id), item.random[id] ?? null),
    setRandom(id, target) { node(id); item.random[id] = target; return h; },
    move(id, at) {
      const n = node(id);
      if (at.row !== undefined) n.row = at.row;
      if (at.col !== undefined) n.col = at.col;
      return h;
    },
    remove(id) {
      item.nodes = item.nodes.filter((n) => n.id !== id);
      for (const table of [item.next, item.prev, item.random]) delete table[id];
      for (const [name, target] of Object.entries(item.pointers)) if (target === id) delete item.pointers[name];
      return h;
    },
    pointer(name, id) { setPointer(item.pointers, name, id); return h; },
    mark(id, mark) { ids(id).forEach((k) => setMark(item.marks, k, mark)); return h; },
    keep(id, mark) { ids(id).forEach((k) => setMark(item.sticky, k, mark)); return h; },
  };
  return h;
}

export function treeHandle(item: TreeItem, levelOrder: readonly (Scalar | null)[]): TreeHandle {
  let counter = 0;
  const create = (value: Scalar): string => {
    const id = `t${counter++}`;
    item.nodes[id] = { value, children: item.mode === 'binary' ? [null, null] : [] };
    return id;
  };
  const node = (id: string): TreeNodeData => {
    const found = item.nodes[id];
    if (!found) throw new Error(`Unknown tree node ${id}`);
    return found;
  };
  const h: TreeHandle = {
    get root() { return item.root; },
    get ids() { return Object.keys(item.nodes); },
    add: (value) => create(value),
    setRoot(id) { item.root = id; return h; },
    value: (id) => node(id).value,
    setValue(id, value) { node(id).value = value; return h; },
    left: (id) => node(id).children[0] ?? null,
    right: (id) => node(id).children[1] ?? null,
    setLeft(id, child) { node(id).children[0] = child; return h; },
    setRight(id, child) { node(id).children[1] = child; return h; },
    children: (id) => node(id).children,
    addChild(parent, value, edge) {
      const id = create(value);
      if (edge !== undefined) node(id).edge = edge;
      node(parent).children.push(id);
      return id;
    },
    child: (parent, edge) => node(parent).children.find((c) => c !== null && item.nodes[c]?.edge === edge) ?? null,
    setLevelOrder(values) {
      item.nodes = {};
      counter = 0;
      item.root = null;
      return buildLevelOrder(values, create, item);
    },
    remove(id) {
      for (const n of Object.values(item.nodes)) n.children = n.children.map((c) => (c === id ? null : c));
      if (item.mode === 'nary') for (const n of Object.values(item.nodes)) n.children = n.children.filter((c) => c !== null);
      if (item.root === id) item.root = null;
      dropSubtree(item, id);
      return h;
    },
    pointer(name, id) { setPointer(item.pointers, name, id); return h; },
    mark(id, mark) { ids(id).forEach((k) => setMark(item.marks, k, mark)); return h; },
    keep(id, mark) { ids(id).forEach((k) => setMark(item.sticky, k, mark)); return h; },
  };
  if (levelOrder.length) h.setLevelOrder(levelOrder);
  return h;
}

function buildLevelOrder(values: readonly (Scalar | null)[], create: (v: Scalar) => string, item: TreeItem): string[] {
  if (!values.length || values[0] === null) return [];
  const created = [create(values[0])];
  item.root = created[0];
  const queue = [created[0]];
  let k = 1;
  while (queue.length && k < values.length) {
    const parent = queue.shift()!;
    for (const side of [0, 1]) {
      if (k < values.length && values[k] !== null) {
        const child = create(values[k]);
        item.nodes[parent].children[side] = child;
        created.push(child);
        queue.push(child);
      }
      k++;
    }
  }
  return created;
}

function dropSubtree(item: TreeItem, id: string) {
  const stack = [id];
  while (stack.length) {
    const current = stack.pop()!;
    const n = item.nodes[current];
    if (!n) continue;
    n.children.forEach((c) => c && stack.push(c));
    delete item.nodes[current];
    for (const [name, target] of Object.entries(item.pointers)) if (target === current) delete item.pointers[name];
  }
}

export function graphHandle(item: GraphItem): GraphHandle {
  const key = (v: string | number) => String(v);
  const edgeKey = (a: string | number, b: string | number) => `${key(a)}->${key(b)}`;
  const findEdge = (a: string | number, b: string | number) =>
    item.edges.findIndex((e) => (e.from === key(a) && e.to === key(b)) || (!item.directed && e.from === key(b) && e.to === key(a)));
  const h: GraphHandle = {
    get nodes() { return item.nodes.map((n) => n.id); },
    node(id, label, at) {
      const existing = item.nodes.find((n) => n.id === key(id));
      if (!existing) item.nodes.push({ id: key(id), label: String(label ?? id), ...at });
      else {
        if (label !== undefined) existing.label = String(label);
        if (at) Object.assign(existing, at);
      }
      return h;
    },
    edge(from, to, weight) {
      if (!item.nodes.some((n) => n.id === key(from))) h.node(from);
      if (!item.nodes.some((n) => n.id === key(to))) h.node(to);
      const at = findEdge(from, to);
      if (at >= 0) item.edges[at].weight = weight;
      else item.edges.push(weight === undefined ? { from: key(from), to: key(to) } : { from: key(from), to: key(to), weight });
      return h;
    },
    removeEdge(from, to) {
      const at = findEdge(from, to);
      if (at >= 0) item.edges.splice(at, 1);
      return h;
    },
    hasEdge: (from, to) => findEdge(from, to) >= 0,
    badge(id, text) {
      if (text === null) delete item.badges[key(id)];
      else item.badges[key(id)] = String(text);
      return h;
    },
    pointer(name, id) { setPointer(item.pointers, name, id === null ? null : key(id)); return h; },
    mark(id, mark) { ids(id).forEach((k) => setMark(item.marks, key(k), mark)); return h; },
    keep(id, mark) { ids(id).forEach((k) => setMark(item.sticky, key(k), mark)); return h; },
    markEdge(from, to, mark) { setMark(item.edgeMarks, edgeKey(from, to), mark); return h; },
    keepEdge(from, to, mark) { setMark(item.edgeSticky, edgeKey(from, to), mark); return h; },
  };
  return h;
}
