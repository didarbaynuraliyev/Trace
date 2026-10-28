import type { LinkedItem, LinkedNode } from '../types';
import { markOf, Panel, pointerColor, show } from './shared';

const W = 46;
const H = 36;
const GAP_X = 44;
const GAP_Y = 78;
const PAD = 16;

const at = (n: LinkedNode) => ({ x: PAD + n.col * (W + GAP_X), y: PAD + n.row * (H + GAP_Y) });

function arrowPath(a: LinkedNode, b: LinkedNode, lane: 'below' | 'above'): string {
  const p = at(a);
  const q = at(b);
  if (a.row === b.row && b.col === a.col + 1) {
    const y = p.y + H / 2 + (lane === 'above' ? -6 : 0);
    return `M ${p.x + W} ${y} L ${q.x - 2} ${y}`;
  }
  if (a.row === b.row && b.col > a.col) {
    const lift = 22 + 10 * (b.col - a.col);
    return `M ${p.x + W / 2} ${p.y} C ${p.x + W / 2} ${p.y - lift} ${q.x + W / 2} ${q.y - lift} ${q.x + W / 2 - 3} ${q.y - 2}`;
  }
  if (a.row === b.row) {
    const dy = lane === 'above' ? -34 : 34;
    const y1 = lane === 'above' ? p.y : p.y + H;
    return `M ${p.x + W / 2} ${y1} C ${p.x + W / 2} ${y1 + dy} ${q.x + W / 2} ${y1 + dy} ${q.x + W / 2 + 4} ${y1 + (dy > 0 ? 2 : -2)}`;
  }
  const down = b.row > a.row;
  return `M ${p.x + W / 2} ${down ? p.y + H : p.y} C ${p.x + W / 2} ${down ? p.y + H + 30 : p.y - 30} ${q.x + W / 2} ${
    down ? q.y - 30 : q.y + H + 30
  } ${q.x + W / 2} ${down ? q.y - 2 : q.y + H + 2}`;
}

export function LinkedView({ item }: { item: LinkedItem }) {
  const byId = new Map(item.nodes.map((n) => [n.id, n]));
  const cols = Math.max(1, ...item.nodes.map((n) => n.col + 1));
  const rows = Math.max(1, ...item.nodes.map((n) => n.row + 1));
  const width = PAD * 2 + cols * (W + GAP_X);
  const height = PAD * 2 + rows * (H + GAP_Y) - GAP_Y + 52;
  const pointerRows = new Map<string, string[]>();
  for (const [name, id] of Object.entries(item.pointers)) pointerRows.set(id, [...(pointerRows.get(id) ?? []), name]);
  const marker = `${item.id}-arrow`;

  const edges = (table: Record<string, string | null>, kind: 'next' | 'prev' | 'random') =>
    Object.entries(table).flatMap(([from, to]) => {
      const a = byId.get(from);
      const b = to ? byId.get(to) : undefined;
      if (!a || !b) return [];
      return [
        <path
          key={`${kind}-${from}`}
          d={arrowPath(a, b, kind === 'next' ? 'below' : 'above')}
          fill="none"
          stroke={kind === 'random' ? 'var(--c-p5)' : 'var(--c-fg-3)'}
          strokeWidth={kind === 'next' ? 1.6 : 1.2}
          strokeDasharray={kind === 'next' ? undefined : '4 3'}
          markerEnd={`url(#${marker}-${kind})`}
        />,
      ];
    });

  return (
    <Panel label={item.label} meta={<span>{item.nodes.length} nodes</span>} wide>
      <div className="overflow-x-auto pb-1">
        <div className="relative" style={{ width, height }}>
          <svg className="absolute inset-0" width={width} height={height} aria-hidden="true">
            <defs>
              {(['next', 'prev', 'random'] as const).map((kind) => (
                <marker key={kind} id={`${marker}-${kind}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={kind === 'random' ? 'var(--c-p5)' : 'var(--c-fg-3)'} />
                </marker>
              ))}
            </defs>
            {edges(item.next, 'next')}
            {edges(item.prev, 'prev')}
            {edges(item.random, 'random')}
          </svg>
          {item.nodes.map((n) => {
            const p = at(n);
            const mark = markOf(item, n.id);
            const names = pointerRows.get(n.id) ?? [];
            return (
              <div key={n.id} className="slide absolute top-0 left-0" style={{ transform: `translate(${p.x}px, ${p.y}px)`, width: W }}>
                <div
                  data-mark={mark}
                  className={`cell mark-${mark ?? 'none'} flex items-center justify-center rounded-md border border-line-strong bg-raised font-mono text-[13px] text-fg`}
                  style={{ height: H }}
                >
                  {show(n.value)}
                </div>
                {item.next[n.id] === null && (
                  <span aria-label="next is null" className="absolute top-2 -right-5 font-mono text-[11px] text-fg-3">
                    ∅
                  </span>
                )}
                <div className="mt-1 flex flex-col items-center font-mono text-[11px] leading-tight font-semibold">
                  {names.map((name) => (
                    <span key={name} style={{ color: pointerColor(name) }}>
                      ▲{name}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}
