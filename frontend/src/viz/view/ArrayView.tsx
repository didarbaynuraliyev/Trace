import type { ArrayItem } from '../types';
import { markOf, Panel, pointerColor, scalarWidth, show, useElementWidth } from './shared';

const GAP = 6;
const BAR_AREA = 150;

export function ArrayView({ item }: { item: ArrayItem }) {
  const [fitRef, available] = useElementWidth<HTMLDivElement>();
  const span = Math.max(item.values.length, maxPointer(item.pointers) + 1);
  const width = cellWidth(item, span, available);
  const step = width + GAP;
  const pointerRows = pointerLayout(item.pointers);
  const totalWidth = span * step;

  return (
    <Panel label={item.label} meta={<span>length {item.values.length}</span>} wide>
      <div ref={fitRef} className="overflow-x-auto pb-1">
        <div className="relative" style={{ width: totalWidth, minHeight: 48 }}>
          {item.range && <RangeBand from={item.range[0]} to={item.range[1]} step={step} width={width} bars={item.style === 'bars'} />}
          {item.style === 'bars' ? <Bars item={item} width={width} step={step} /> : <Cells item={item} width={width} step={step} />}
        </div>
        <div className="relative" style={{ width: totalWidth, height: pointerRows.depth * 20 + 4 }}>
          {Object.entries(item.pointers).map(([name, index]) => (
            <span
              key={name}
              className="slide absolute top-0 flex flex-col items-center font-mono text-[11px] font-semibold"
              style={{
                color: pointerColor(name),
                width,
                transform: `translate(${index * step}px, ${pointerRows.row[name] * 20}px)`,
              }}
            >
              <span aria-hidden="true" className="leading-none">▲</span>
              <span className="leading-tight">{name}</span>
            </span>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function cellWidth(item: ArrayItem, span: number, available: number): number {
  const shown = item.values.map((v) => (v === null ? '' : v));
  const natural = item.style === 'chars' ? scalarWidth(shown, 30, 44) : scalarWidth(shown, 38, 84);
  if (available <= 0 || span === 0) return natural;
  const longest = shown.reduce<number>((m, v) => Math.max(m, show(v).length), 1);
  const smallest = Math.min(natural, Math.max(item.style === 'bars' ? 18 : 24, Math.ceil(8 + longest * 7.8)));
  return Math.max(smallest, Math.min(natural, Math.floor(available / span) - GAP));
}

function Cells({ item, width, step }: { item: ArrayItem; width: number; step: number }) {
  return (
    <div className="relative flex" style={{ gap: GAP }}>
      {item.values.map((value, index) => (
        <div key={index} className="flex flex-col items-center" style={{ width }}>
          <div
            data-mark={markOf(item, index)}
            className={`cell mark-${markOf(item, index) ?? 'none'} flex h-10 w-full items-center justify-center rounded-md border font-mono text-[13px] text-fg ${
              value === null ? 'border-dashed border-line-strong bg-transparent' : 'border-line-strong bg-raised'
            }`}
          >
            {value === null ? <span className="sr-only">empty</span> : show(value)}
          </div>
          <span className="mt-0.5 font-mono text-[10px] text-fg-3">{index}</span>
        </div>
      ))}
      {item.values.length === 0 && (
        <span className="flex h-10 items-center font-mono text-[12px]/4 text-fg-3" style={{ width: step * 2 }}>
          empty
        </span>
      )}
    </div>
  );
}

function Bars({ item, width }: { item: ArrayItem; width: number; step: number }) {
  const numbers = item.values.map((v) => (typeof v === 'number' ? v : 0));
  const top = Math.max(1, ...numbers, ...Object.values(item.fills));
  const scale = (n: number) => (Math.max(0, n) / top) * (BAR_AREA - 22);

  return (
    <div className="relative flex items-end" style={{ gap: GAP, height: BAR_AREA + 18 }}>
      {numbers.map((value, index) => {
        const mark = markOf(item, index);
        const water = Math.max(0, (item.fills[index] ?? 0) - value);
        return (
          <div key={index} className="flex flex-col items-center justify-end" style={{ width, height: '100%' }}>
            <span className="mb-0.5 font-mono text-[10px] text-fg-2">{value}</span>
            <div
              className="slide w-full rounded-t-sm bg-water/35"
              style={{ height: scale(water), transition: 'height 260ms ease' }}
              aria-hidden="true"
            />
            <div
              data-mark={mark}
              className={`cell mark-${mark ?? 'none'} w-full rounded-b-sm border border-line-strong bg-bar ${water > 0 ? '' : 'rounded-t-sm'}`}
              style={{ height: Math.max(2, scale(value)), transition: 'height 260ms ease, background-color 220ms ease' }}
            />
            <span className="mt-0.5 font-mono text-[10px] text-fg-3">{index}</span>
          </div>
        );
      })}
    </div>
  );
}

function RangeBand({ from, to, step, width, bars }: { from: number; to: number; step: number; width: number; bars: boolean }) {
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  return (
    <div
      aria-hidden="true"
      className="slide absolute rounded-lg border border-dashed border-accent/70 bg-accent-soft"
      style={{
        top: bars ? 0 : -5,
        height: bars ? BAR_AREA + 4 : 50,
        left: -4,
        width: (hi - lo) * step + width + 8,
        transform: `translateX(${lo * step}px)`,
        transition: 'transform 260ms cubic-bezier(0.2,0.8,0.2,1), width 260ms cubic-bezier(0.2,0.8,0.2,1)',
      }}
    />
  );
}

function pointerLayout(pointers: Record<string, number>) {
  const row: Record<string, number> = {};
  const used = new Map<number, number>();
  for (const [name, index] of Object.entries(pointers)) {
    const n = used.get(index) ?? 0;
    row[name] = n;
    used.set(index, n + 1);
  }
  const depth = Math.max(1, ...[...used.values()]) * 1.6;
  return { row, depth };
}

function maxPointer(pointers: Record<string, number>): number {
  return Math.max(-1, ...Object.values(pointers));
}
