import type { GridItem } from '../types';
import { markOf, Panel, pointerColor, show, useElementWidth } from './shared';

const CELL = 36;
const MIN_CELL = 24;

export function GridView({ item }: { item: GridItem }) {
  const pointersAt = new Map<string, string[]>();
  for (const [name, [r, c]] of Object.entries(item.pointers)) {
    const key = `${r},${c}`;
    pointersAt.set(key, [...(pointersAt.get(key) ?? []), name]);
  }
  const cols = item.cells[0]?.length ?? 0;
  const [fitRef, available] = useElementWidth<HTMLDivElement>();
  const labelWidth = item.rowLabels ? 20 : 0;
  const fitted = available > 0 && cols > 0 ? Math.floor((available - labelWidth) / cols) - 4 : CELL;
  const size = Math.max(MIN_CELL, Math.min(CELL, fitted));
  const meta = (
    <>
      <span>
        {item.cells.length} × {cols}
      </span>
      {Object.entries(item.pointers).map(([name, [r, c]]) => (
        <span key={name}>
          <span className="font-semibold" style={{ color: pointerColor(name) }}>
            {name}
          </span>{' '}
          ({r}, {c})
        </span>
      ))}
    </>
  );

  return (
    <Panel label={item.label} meta={meta} wide>
      <div ref={fitRef} className="overflow-x-auto pb-1">
        <table className="border-separate border-spacing-1 font-mono text-[12.5px]">
          {item.colLabels && (
            <thead>
              <tr>
                {item.rowLabels && <th />}
                {item.colLabels.map((label, c) => (
                  <th key={c} scope="col" className="px-1 text-[10px] font-normal text-fg-3">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {item.cells.map((row, r) => (
              <tr key={r}>
                {item.rowLabels && (
                  <th scope="row" className="pr-1 text-right text-[10px] font-normal text-fg-3">
                    {item.rowLabels[r]}
                  </th>
                )}
                {row.map((value, c) => {
                  const mark = markOf(item, `${r},${c}`);
                  const names = pointersAt.get(`${r},${c}`);
                  return (
                    <td key={c} className="p-0">
                      <div
                        data-mark={mark}
                        className={`cell mark-${mark ?? 'none'} flex items-center justify-center rounded-md border border-line-strong bg-raised text-fg`}
                        style={{ width: size, height: size, boxShadow: names ? `0 0 0 2px ${pointerColor(names[0])}` : undefined }}
                      >
                        {value === null ? <span className="sr-only">empty</span> : show(value)}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
