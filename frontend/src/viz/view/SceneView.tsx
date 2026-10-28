import type { ReactNode } from 'react';
import type { Frame, Item } from '../types';
import { ArrayView } from './ArrayView';
import { CallsView, MapView, SeqView, SetView, VarsView } from './CollectionViews';
import { GridView } from './GridView';

function render(item: Item): ReactNode {
  switch (item.kind) {
    case 'array':
      return <ArrayView item={item} />;
    case 'grid':
      return <GridView item={item} />;
    case 'map':
      return <MapView item={item} />;
    case 'set':
      return <SetView item={item} />;
    case 'vars':
      return <VarsView item={item} />;
    case 'stack':
    case 'queue':
      return <SeqView item={item} />;
    case 'calls':
      return <CallsView item={item} />;
  }
}

const isWide = (item: Item) => item.kind === 'array' || item.kind === 'grid';

export function SceneView({ frame }: { frame: Frame }) {
  const groups: Item[][] = [];
  for (const item of frame.items) {
    const last = groups.at(-1);
    if (!isWide(item) && last && !isWide(last[0])) last.push(item);
    else groups.push([item]);
  }
  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) =>
        isWide(group[0]) ? (
          <div key={group[0].id}>{render(group[0])}</div>
        ) : (
          <div key={group[0].id} className="flex flex-wrap items-start gap-x-8 gap-y-5">
            {group.map((item) => (
              <div key={item.id}>{render(item)}</div>
            ))}
          </div>
        ),
      )}
    </div>
  );
}
