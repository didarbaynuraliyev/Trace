import type { ProblemDetail } from '../api/types';

export type FileMap = Record<string, string>;

export function starterFiles(problem: ProblemDetail): FileMap {
  return Object.fromEntries(problem.files.filter((f) => f.editable).map((f) => [f.name, f.content]));
}

export function readFiles(code: string | null, starter: FileMap): FileMap {
  const saved = parse(code);
  return Object.fromEntries(
    Object.entries(starter).map(([name, content]) => [name, typeof saved[name] === 'string' ? saved[name] : content]),
  );
}

export const writeFiles = (files: FileMap): string => JSON.stringify(files);

export function initialCode(problem: ProblemDetail, saved: string | null): string {
  if (problem.kind !== 'project') return saved ?? problem.starterCode;
  return writeFiles(readFiles(saved, starterFiles(problem)));
}

export function starterCode(problem: ProblemDetail): string {
  return problem.kind === 'project' ? writeFiles(starterFiles(problem)) : problem.starterCode;
}

function parse(code: string | null): Record<string, unknown> {
  if (!code) return {};
  try {
    const value: unknown = JSON.parse(code);
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
