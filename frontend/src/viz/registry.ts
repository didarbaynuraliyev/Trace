import type { TraceFn } from './api';

const modules = import.meta.glob<{ default: TraceFn<unknown> }>('../../../content/problems/*/trace.ts');
const approaches = import.meta.glob<{ default: TraceFn<unknown> }>('../../../content/problems/*/approaches/*/trace.ts');

export async function loadTrace(slug: string, approach?: string): Promise<TraceFn<unknown> | null> {
  const loader = approach
    ? approaches[`../../../content/problems/${slug}/approaches/${approach}/trace.ts`]
    : modules[`../../../content/problems/${slug}/trace.ts`];
  return loader ? (await loader()).default : null;
}
