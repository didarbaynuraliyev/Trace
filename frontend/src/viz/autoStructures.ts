import type { HeapNode, Rep } from '../api/types';
import type { GraphItem, Item, LinkedItem, Scalar, TreeItem } from './types';

type Heap = Record<string, HeapNode>;

const MAX_NODES = 60;
const isRef = (rep: Rep | undefined): rep is { r: string } => typeof rep === 'object' && rep !== null && 'r' in rep;

export interface StructureLayout {
  linked: Map<string, { row: number; col: number }>;
  rows: number;
  graphOrder: string[];
}

export function newLayout(): StructureLayout {
  return { linked: new Map(), rows: 0, graphOrder: [] };
}

export class StructureScanner {
  private linked: LinkedItem | null = null;
  private graph: GraphItem | null = null;
  private readonly trees: TreeItem[] = [];
  private readonly owners = new Map<string, Item>();

  constructor(
    private readonly heap: Heap,
    private readonly layout: StructureLayout,
    private readonly value: (rep: Rep) => Scalar,
  ) {}

  scan(rep: Rep) {
    if (!isRef(rep) || this.owners.has(rep.r)) return;
    const fields = this.heap[rep.r]?.f;
    if (!fields || this.heap[rep.r].k !== 'obj') return;
    if ('left' in fields || 'right' in fields) this.addTree(rep.r);
    else if ('next' in fields || 'random' in fields) this.addLinked(rep.r);
    else if ('neighbors' in fields) this.addGraph(rep.r);
  }

  owns(rep: Rep): boolean {
    return isRef(rep) && this.owners.has(rep.r);
  }

  point(name: string, rep: Rep) {
    if (!isRef(rep)) return;
    const owner = this.owners.get(rep.r);
    if (owner && 'pointers' in owner) owner.pointers[name] = rep.r;
  }

  items(): Item[] {
    return [...this.trees, ...(this.linked ? [this.linked] : []), ...(this.graph ? [this.graph] : [])];
  }

  private fields(id: string) {
    return this.heap[id]?.f ?? {};
  }

  private addTree(rootId: string) {
    const item: TreeItem = {
      kind: 'tree', id: `auto-tree-${rootId}`, label: 'tree', mode: 'binary', root: rootId, nodes: {}, pointers: {}, marks: {}, sticky: {},
    };
    const queue = [rootId];
    while (queue.length && Object.keys(item.nodes).length < MAX_NODES * 2) {
      const id = queue.shift()!;
      if (item.nodes[id] || !this.heap[id]?.f) continue;
      const f = this.fields(id);
      const children = [f.left, f.right].map((c) => (isRef(c) && this.heap[c.r] ? c.r : null));
      item.nodes[id] = { value: this.value(f.val ?? null), children };
      this.owners.set(id, item);
      children.forEach((c) => c && queue.push(c));
    }
    this.trees.push(item);
  }

  private addLinked(start: string) {
    const item = (this.linked ??= {
      kind: 'linked', id: 'auto-linked', label: 'linked nodes', nodes: [], next: {}, prev: {}, random: {}, pointers: {}, marks: {}, sticky: {},
    });
    const chain: string[] = [];
    for (let id: string | null = start; id && !chain.includes(id) && !this.owners.has(id) && chain.length < MAX_NODES; ) {
      chain.push(id);
      const next: Rep | undefined = this.fields(id).next;
      id = isRef(next) && this.heap[next.r] ? next.r : null;
    }
    this.place(chain);
    for (const id of chain) this.addLinkedNode(item, id);
  }

  private place(chain: string[]) {
    const known = chain.map((id) => this.layout.linked.get(id)).find(Boolean);
    const row = known?.row ?? this.layout.rows++;
    for (const id of chain) {
      if (this.layout.linked.has(id)) continue;
      const cols = [...this.layout.linked.values()].filter((p) => p.row === row).map((p) => p.col);
      this.layout.linked.set(id, { row, col: Math.max(-1, ...cols) + 1 });
    }
  }

  private addLinkedNode(item: LinkedItem, id: string) {
    const f = this.fields(id);
    const at = this.layout.linked.get(id)!;
    item.nodes.push({ id, value: this.value(f.val ?? null), row: at.row, col: at.col });
    this.owners.set(id, item);
    item.next[id] = isRef(f.next) ? f.next.r : null;
    if ('prev' in f) item.prev[id] = isRef(f.prev) ? f.prev.r : null;
    if ('random' in f) item.random[id] = isRef(f.random) ? f.random.r : null;
  }

  private addGraph(start: string) {
    const item = (this.graph ??= {
      kind: 'graph', id: 'auto-graph', label: 'graph', directed: false, nodes: [], edges: [], edgeMarks: {}, edgeSticky: {},
      badges: {}, pointers: {}, marks: {}, sticky: {},
    });
    const queue = [start];
    while (queue.length && item.nodes.length < MAX_NODES) {
      const id = queue.shift()!;
      if (this.owners.has(id)) continue;
      this.owners.set(id, item);
      if (!this.layout.graphOrder.includes(id)) this.layout.graphOrder.push(id);
      item.nodes.push({ id, label: String(this.value(this.fields(id).val ?? null)) });
      for (const n of this.neighbors(id)) {
        if (!item.edges.some((e) => (e.from === n && e.to === id) || (e.from === id && e.to === n))) item.edges.push({ from: id, to: n });
        queue.push(n);
      }
    }
    item.nodes.sort((a, b) => this.layout.graphOrder.indexOf(a.id) - this.layout.graphOrder.indexOf(b.id));
  }

  private neighbors(id: string): string[] {
    const list = this.fields(id).neighbors;
    if (!isRef(list)) return [];
    const values = (this.heap[list.r]?.v as Rep[] | undefined) ?? [];
    return values.filter(isRef).map((r) => r.r).filter((r) => !!this.heap[r]);
  }
}
