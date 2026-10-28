import type { GraphItem, Mark } from '../types';
import { markOf, Panel, pointerColor } from './shared';

const W = 460;
const H = 320;
const PAD = 34;
const R = 18;

const EDGE_COLOR: Record<Mark, string> = {
  active: 'var(--c-active)',
  compare: 'var(--c-compare)',
  found: 'var(--c-found)',
  done: 'var(--c-line-strong)',
  bad: 'var(--c-bad)',
  muted: 'var(--c-line)',
};

function positions(item: GraphItem): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  const given = item.nodes.length > 0 && item.nodes.every((n) => n.x !== undefined && n.y !== undefined);
  if (given) {
    const xs = item.nodes.map((n) => n.x!);
    const ys = item.nodes.map((n) => n.y!);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const scale = Math.min((W - PAD * 2) / Math.max(1, maxX - minX), (H - PAD * 2) / Math.max(1, maxY - minY));
    for (const n of item.nodes) out.set(n.id, { x: PAD + (n.x! - minX) * scale, y: H - PAD - (n.y! - minY) * scale });
    return out;
  }
  const count = Math.max(1, item.nodes.length);
  const radius = Math.min(W, H) / 2 - PAD;
  item.nodes.forEach((n, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    out.set(n.id, { x: W / 2 + radius * Math.cos(angle), y: H / 2 + radius * Math.sin(angle) });
  });
  return out;
}

function edgeMark(item: GraphItem, from: string, to: string): Mark | undefined {
  const keys = item.directed ? [`${from}->${to}`] : [`${from}->${to}`, `${to}->${from}`];
  for (const k of keys) if (item.edgeMarks[k]) return item.edgeMarks[k];
  for (const k of keys) if (item.edgeSticky[k]) return item.edgeSticky[k];
  return undefined;
}

export function GraphView({ item }: { item: GraphItem }) {
  const pos = positions(item);
  const marker = `${item.id}-head`;
  const pointerAt = new Map<string, string[]>();
  for (const [name, id] of Object.entries(item.pointers)) pointerAt.set(id, [...(pointerAt.get(id) ?? []), name]);

  return (
    <Panel label={item.label} meta={<span>{item.nodes.length} nodes · {item.edges.length} edges</span>} wide>
      <div className="overflow-x-auto pb-1">
        <div className="relative" style={{ width: W, height: H }}>
          <svg className="absolute inset-0" width={W} height={H} aria-hidden="true">
            <defs>
              <marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke" />
              </marker>
            </defs>
            {item.edges.map((e) => {
              const a = pos.get(e.from);
              const b = pos.get(e.to);
              if (!a || !b) return null;
              if (e.from === e.to) {
                const mark = edgeMark(item, e.from, e.to);
                return (
                  <g key={`${e.from}-${e.to}`}>
                    <path
                      d={`M ${a.x + 12} ${a.y - 14} C ${a.x + 44} ${a.y - 54} ${a.x + 58} ${a.y + 4} ${a.x + 18} ${a.y + 4}`}
                      fill="none"
                      stroke={mark ? EDGE_COLOR[mark] : 'var(--c-fg-3)'}
                      strokeWidth={1.5}
                      markerEnd={item.directed ? `url(#${marker})` : undefined}
                    />
                    {e.weight !== undefined && (
                      <text x={a.x + 46} y={a.y - 26} fontSize="11" fontFamily="var(--font-mono)" fill="var(--c-fg-2)"
                        stroke="var(--c-panel)" strokeWidth={3} paintOrder="stroke">
                        {String(e.weight)}
                      </text>
                    )}
                  </g>
                );
              }
              const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
              const [ux, uy] = [(b.x - a.x) / len, (b.y - a.y) / len];
              const twoWay = item.directed && item.edges.some((o) => o.from === e.to && o.to === e.from);
              const [ox, oy] = twoWay ? [-uy * 6, ux * 6] : [0, 0];
              const mark = edgeMark(item, e.from, e.to);
              const stroke = mark ? EDGE_COLOR[mark] : 'var(--c-fg-3)';
              return (
                <g key={`${e.from}-${e.to}`} style={{ transition: 'opacity 200ms' }} opacity={mark === 'muted' ? 0.35 : 1}>
                  <line
                    x1={a.x + ux * R + ox}
                    y1={a.y + uy * R + oy}
                    x2={b.x - ux * (R + 2) + ox}
                    y2={b.y - uy * (R + 2) + oy}
                    stroke={stroke}
                    strokeWidth={mark && mark !== 'done' ? 2.6 : 1.5}
                    markerEnd={item.directed ? `url(#${marker})` : undefined}
                  />
                  {e.weight !== undefined && (
                    <text
                      x={(a.x + b.x) / 2 + ox * 2.2}
                      y={(a.y + b.y) / 2 - 4 + oy * 2.2}
                      textAnchor="middle"
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                      fill="var(--c-fg-2)"
                      stroke="var(--c-panel)"
                      strokeWidth={3}
                      paintOrder="stroke"
                    >
                      {String(e.weight)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          {item.nodes.map((n) => {
            const p = pos.get(n.id)!;
            const mark = markOf(item, n.id);
            const names = pointerAt.get(n.id) ?? [];
            return (
              <div
                key={n.id}
                className="slide absolute top-0 left-0 flex flex-col items-center"
                style={{ transform: `translate(${p.x - R}px, ${p.y - R}px)`, width: R * 2 }}
              >
                {item.badges[n.id] && (
                  <span className="absolute -top-4 rounded bg-panel px-1 font-mono text-[10px] whitespace-nowrap text-fg-2">
                    {item.badges[n.id]}
                  </span>
                )}
                <div
                  data-mark={mark}
                  className={`cell mark-${mark ?? 'none'} flex items-center justify-center rounded-full border border-line-strong bg-raised font-mono text-[12px] text-fg`}
                  style={{ width: R * 2, height: R * 2 }}
                >
                  {n.label}
                </div>
                {names.length > 0 && (
                  <span className="mt-0.5 font-mono text-[10.5px] leading-none font-semibold" style={{ color: pointerColor(names[0]) }}>
                    {names.join(',')}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}
