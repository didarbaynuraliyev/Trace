import type { Category, Difficulty, ProblemSummary } from '../api/types';

export const ALL_TOPICS = 'all';

export type DifficultyFilter = 'all' | Difficulty;
export type StatusFilter = 'all' | 'new' | 'attempted' | 'solved';

export interface Filters {
  topic: string;
  difficulty: DifficultyFilter;
  status: StatusFilter;
  query: string;
}

export interface Placed {
  problem: ProblemSummary;
  topic: Category;
}

export const isReady = (problem: ProblemSummary) => problem.available && problem.availableInLanguage;

export function nextProblem(categories: Category[]): Placed | undefined {
  for (const topic of categories) {
    for (const problem of topic.problems) {
      if (isReady(problem) && problem.status !== 'solved') return { problem, topic };
    }
  }
  return undefined;
}

export function tryAgain(categories: Category[], skip?: string): Placed | undefined {
  let latest: Placed | undefined;
  for (const topic of categories) {
    for (const problem of topic.problems) {
      if (problem.status !== 'attempted' || !isReady(problem) || problem.slug === skip) continue;
      if (!latest || (problem.updatedAt ?? '') > (latest.problem.updatedAt ?? '')) latest = { problem, topic };
    }
  }
  return latest;
}

export function knownTopic(categories: Category[], id: string | null | undefined): string | undefined {
  if (!id) return undefined;
  if (id === ALL_TOPICS) return ALL_TOPICS;
  return categories.some((c) => c.id === id) ? id : undefined;
}

const matches = (problem: ProblemSummary, filters: Filters, query: string) =>
  (filters.difficulty === 'all' || problem.difficulty === filters.difficulty) &&
  (filters.status === 'all' || problem.status === filters.status) &&
  (!query || problem.title.toLowerCase().includes(query));

export function visibleTopics(categories: Category[], filters: Filters): Category[] {
  const query = filters.query.trim().toLowerCase();
  const all = filters.topic === ALL_TOPICS;
  return categories
    .filter((c) => all || c.id === filters.topic)
    .map((c) => ({
      ...c,
      problems: c.problems.filter((p) => matches(p, filters, query)),
    }))
    .filter((c) => !all || c.problems.length > 0);
}

export const solvedIn = (problems: ProblemSummary[]) => problems.filter((p) => p.status === 'solved').length;

const DAY = 86_400_000;
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export function workedOn(iso: string | null, now: Date = new Date()): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(undefined, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}
