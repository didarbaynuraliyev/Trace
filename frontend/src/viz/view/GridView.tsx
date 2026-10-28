import type { GridItem } from '../types';
import { markOf, Panel, pointerColor, show } from './shared';

export function GridView({ item }: { item: GridItem }) {
  const pointersAt = new Map<string, string[]>();
  for (const [name, [r, c]] of Object.entries(item.pointers)) {
    const key = `${r},${c}`;
    pointersAt.set(key, [...(pointersAt.get(key) ?? []), name]);
  }
  const cols = item.cells[0]?.length ?? 0;

  return (
    <Panel label={item.label} meta={<span>{item.cells.length} × {cols}</span>} wide>
      <div className="overflow-x-auto pb-1">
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
                        className={`cell mark-${mark ?? 'none'} relative flex size-9 items-center justify-center rounded-md border border-line-strong bg-raised text-fg`}
                        style={names ? { boxShadow: `0 0 0 2px ${pointerColor(names[0])}` } : undefined}
                      >
                        {value === null ? <span className="sr-only">empty</span> : show(value)}
                        {names && (
                          <span
                            className="absolute -top-2 -right-1 rounded px-0.5 text-[9px] font-semibold"
                            style={{ color: pointerColor(names[0]), background: 'var(--c-panel)' }}
                          >
                            {names.join(',')}
                          </span>
                        )}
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
