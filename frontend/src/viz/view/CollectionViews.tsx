import type { CallsItem, MapItem, SeqItem, SetItem, VarsItem } from '../types';
import { markOf, Panel, show } from './shared';

const chip =
  'cell inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong bg-raised px-2.5 font-mono text-[12.5px] text-fg';

export function MapView({ item }: { item: MapItem }) {
  return (
    <Panel label={item.label} meta={<span>{item.entries.length} entries</span>}>
      {item.entries.length === 0 ? (
        <p className="font-mono text-[12px]/4 text-fg-3">empty</p>
      ) : (
        <div className="grid max-h-72 min-w-36 grid-cols-[auto_1fr] gap-x-1 gap-y-1 overflow-auto">
          {item.entries.map(([key, value]) => {
            const mark = markOf(item, String(key));
            return (
              <div key={String(key)} className="contents">
                <div data-mark={mark} className={`${chip} mark-${mark ?? 'none'} justify-center`}>
                  {show(key)}
                </div>
                <div data-mark={mark} className={`${chip} mark-${mark ?? 'none'} text-fg-2`}>
                  <span aria-hidden="true" className="text-fg-3">→</span>
                  {show(value)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

export function SetView({ item }: { item: SetItem }) {
  return (
    <Panel label={item.label} meta={<span>size {item.values.length}</span>}>
      <div className="flex max-w-xl flex-wrap gap-1.5">
        {item.values.length === 0 && <span className="font-mono text-[12px]/4 text-fg-3">empty</span>}
        {item.values.map((value) => {
          const mark = markOf(item, String(value));
          return (
            <span key={String(value)} data-mark={mark} className={`${chip} mark-${mark ?? 'none'}`}>
              {show(value)}
            </span>
          );
        })}
      </div>
    </Panel>
  );
}

export function VarsView({ item }: { item: VarsItem }) {
  return (
    <Panel label={item.label}>
      <div className="flex max-w-xl flex-wrap gap-1.5">
        {item.vars.length === 0 && <span className="font-mono text-[12px]/4 text-fg-3">none yet</span>}
        {item.vars.map(([name, value]) => {
          const mark = markOf(item, name);
          return (
            <span key={name} data-mark={mark} className={`${chip} mark-${mark ?? 'none'}`}>
              <span className="text-fg-3">{name}</span>
              <span aria-hidden="true" className="text-fg-3">=</span>
              <span>{show(value)}</span>
            </span>
          );
        })}
      </div>
    </Panel>
  );
}

export function SeqView({ item }: { item: SeqItem }) {
  const stack = item.kind === 'stack';
  const order = stack ? item.values.map((v, i) => [v, i] as const).reverse() : item.values.map((v, i) => [v, i] as const);
  return (
    <Panel label={item.label} meta={<span>{stack ? 'top ↑' : 'front ←'}</span>}>
      <div className={`flex gap-1.5 ${stack ? 'min-w-20 flex-col' : 'flex-wrap items-center'}`}>
        {order.length === 0 && <span className="font-mono text-[12px]/4 text-fg-3">empty</span>}
        {order.map(([value, index]) => {
          const mark = markOf(item, index);
          return (
            <span key={index} data-mark={mark} className={`${chip} mark-${mark ?? 'none'} justify-center`}>
              {show(value)}
            </span>
          );
        })}
      </div>
    </Panel>
  );
}

export function CallsView({ item }: { item: CallsItem }) {
  return (
    <Panel label={item.label} meta={<span>depth {item.frames.length}</span>}>
      <ol className="flex flex-col gap-1">
        {item.frames.map((frame, index) => (
          <li
            key={index}
            className={`rounded-md border px-2.5 py-1 font-mono text-[12px]/4 ${
              frame.active ? 'border-accent/60 bg-accent-soft text-fg' : 'border-line text-fg-3'
            }`}
          >
            {frame.method}
            <span className="text-fg-3">:{frame.line}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
