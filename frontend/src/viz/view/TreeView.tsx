import type { TreeItem } from '../types';
import { markOf, Panel, pointerColor, show } from './shared';

const NODE = 36;
const STEP_X = 42;
const STEP_Y = 62;
const PAD = 20;

interface Layout {
  pos: Map<string, { x: number; y: number }>;
  edges: { from: string; to: string; label?: string }[];
  width: number;
  height: number;
}

function layoutTree(item: TreeItem): Layout {
  const pos = new Map<string, { x: number; y: number }>();
  const edges: Layout['edges'] = [];
  let column = 0;
  let depthMax = 0;
  const seen = new Set<string>();

  const binary = (id: string | null, depth: number) => {
    if (!id || seen.has(id) || !item.nodes[id]) return;
    seen.add(id);
    const [left, right] = item.nodes[id].children;
    if (left && item.nodes[left]) edges.push({ from: id, to: left });
    binary(left ?? null, depth + 1);
    pos.set(id, { x: column++, y: depth });
    depthMax = Math.max(depthMax, depth);
    if (right && item.nodes[right]) edges.push({ from: id, to: right });
    binary(right ?? null, depth + 1);
  };

  const nary = (id: string, depth: number): number => {
    seen.add(id);
    depthMax = Math.max(depthMax, depth);
    const kids = item.nodes[id].children.filter((c): c is string => !!c && !!item.nodes[c] && !seen.has(c));
    if (!kids.length) {
      pos.set(id, { x: column++, y: depth });
      return pos.get(id)!.x;
    }
    const xs = kids.map((k) => {
      edges.push({ from: id, to: k, label: item.nodes[k].edge });
      return nary(k, depth + 1);
    });
    pos.set(id, { x: (xs[0] + xs[xs.length - 1]) / 2, y: depth });
    return pos.get(id)!.x;
  };

  if (item.root && item.nodes[item.root]) {
    if (item.mode === 'binary') binary(item.root, 0);
    else nary(item.root, 0);
  }
  const loose = Object.keys(item.nodes).filter((id) => !seen.has(id));
  const looseRow = item.root ? depthMax + 1.4 : 0;
  loose.forEach((id, i) => pos.set(id, { x: i, y: looseRow }));
  const cols = Math.max(column, loose.length, 1);
  const rows = Math.max(depthMax + 1, loose.length ? looseRow + 1 : 1);
  return { pos, edges, width: PAD * 2 + cols * STEP_X, height: PAD * 2 + rows * STEP_Y };
}

export function TreeView({ item }: { item: TreeItem }) {
  const { pos, edges, width, height } = layoutTree(item);
  const pointerAt = new Map<string, string[]>();
  for (const [name, id] of Object.entries(item.pointers)) pointerAt.set(id, [...(pointerAt.get(id) ?? []), name]);
  const center = (id: string) => {
    const p = pos.get(id)!;
    return { x: PAD + p.x * STEP_X + NODE / 2, y: PAD + p.y * STEP_Y + NODE / 2 };
  };

  return (
    <Panel label={item.label} meta={<span>{Object.keys(item.nodes).length} nodes</span>} wide>
      <div className="overflow-x-auto pb-1">
        <div className="relative" style={{ width, height: height + 12 }}>
          <svg className="absolute inset-0" width={width} height={height} aria-hidden="true">
            {edges.map((e) => {
              const a = center(e.from);
              const b = center(e.to);
              return (
                <g key={`${e.from}-${e.to}`}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--c-line-strong)" strokeWidth={1.6} />
                  {e.label && (
                    <text
                      x={a.x + (b.x - a.x) * 0.62 + 6}
                      y={a.y + (b.y - a.y) * 0.62}
                      fontSize="11"
                      fill="var(--c-fg-2)"
                      fontFamily="var(--font-mono)"
                      stroke="var(--c-panel)"
                      strokeWidth={3}
                      paintOrder="stroke"
                    >
                      {e.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          {[...pos.keys()].map((id) => {
            const p = pos.get(id)!;
            const mark = markOf(item, id);
            const names = pointerAt.get(id) ?? [];
            return (
              <div
                key={id}
                className="slide absolute top-0 left-0 flex flex-col items-center"
                style={{ transform: `translate(${PAD + p.x * STEP_X}px, ${PAD + p.y * STEP_Y}px)`, width: NODE }}
              >
                <div
                  data-mark={mark}
                  className={`cell mark-${mark ?? 'none'} flex items-center justify-center rounded-full border border-line-strong bg-raised font-mono text-[12.5px] text-fg`}
                  style={{ width: NODE, height: NODE }}
                >
                  {show(item.nodes[id].value)}
                </div>
                {names.length > 0 && (
                  <span className="mt-0.5 font-mono text-[10.5px] leading-none font-semibold whitespace-nowrap" style={{ color: pointerColor(names[0]) }}>
                    {names.join(',')}
                  </span>
                )}
              </div>
            );
          })}
          {Object.keys(item.nodes).length === 0 && <p className="font-mono text-xs text-fg-3">empty tree</p>}
        </div>
      </div>
    </Panel>
  );
}
