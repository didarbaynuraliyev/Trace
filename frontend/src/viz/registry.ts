import type { TraceFn } from './api';

const modules = import.meta.glob<{ default: TraceFn<unknown> }>('../../../content/problems/*/trace.ts');

export async function loadTrace(slug: string): Promise<TraceFn<unknown> | null> {
  const loader = modules[`../../../content/problems/${slug}/trace.ts`];
  return loader ? (await loader()).default : null;
}
