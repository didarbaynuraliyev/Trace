import type { ReactNode } from 'react';
import type { Frame, Item } from '../types';
import { ArrayView } from './ArrayView';
import { CallsView, MapView, SeqView, SetView, VarsView } from './CollectionViews';
import { GraphView } from './GraphView';
import { GridView } from './GridView';
import { LinkedView } from './LinkedView';
import { TreeView } from './TreeView';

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
    case 'linked':
      return <LinkedView item={item} />;
    case 'tree':
      return <TreeView item={item} />;
    case 'graph':
      return <GraphView item={item} />;
  }
}

const WIDE = new Set<Item['kind']>(['array', 'grid', 'linked', 'tree', 'graph']);
const isWide = (item: Item) => WIDE.has(item.kind);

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
