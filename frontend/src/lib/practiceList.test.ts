import { describe, expect, it } from 'vitest';
import type { Category, Difficulty, ProblemSummary, ProgressStatus } from '../api/types';
import { ALL_TOPICS, knownTopic, nextProblem, tryAgain, visibleTopics, workedOn, type Filters } from './practiceList';

const problem = (slug: string, status: ProgressStatus = 'new', difficulty: Difficulty = 'easy', updatedAt: string | null = null): ProblemSummary => ({
  number: 0,
  slug,
  title: slug.replace(/-/g, ' '),
  difficulty,
  available: true,
  approaches: 2,
  status,
  solvedClean: false,
  updatedAt,
  solvedAt: null,
  kind: 'function',
  languages: ['java'],
  availableInLanguage: true,
});

const topic = (id: string, problems: ProblemSummary[]): Category => ({
  id,
  title: id,
  summary: '',
  problems,
});

const TOPICS = [
  topic('lookups', [problem('two-sum', 'solved'), problem('group-anagrams', 'attempted', 'medium', '2026-11-20T10:00:00Z')]),
  topic('trees', [problem('same-tree', 'attempted', 'easy', '2026-12-01T09:00:00Z'), problem('max-path-sum', 'new', 'hard')]),
];

const filters = (overrides: Partial<Filters> = {}): Filters => ({
  topic: ALL_TOPICS,
  difficulty: 'all',
  status: 'all',
  query: '',
  ...overrides,
});

describe('the problem to solve next', () => {
  it('is the first problem in order that is not solved', () => {
    expect(nextProblem(TOPICS)?.problem.slug).toBe('group-anagrams');
    expect(nextProblem(TOPICS)?.topic.id).toBe('lookups');
  });

  it('skips problems that are not ready yet', () => {
    const waiting = [topic('t', [{ ...problem('soon'), available: false }, problem('ready')])];
    expect(nextProblem(waiting)?.problem.slug).toBe('ready');
  });

  it('is missing when everything is solved', () => {
    expect(nextProblem([topic('t', [problem('a', 'solved')])])).toBeUndefined();
  });
});

describe('the problems in the chosen language', () => {
  const notInLanguage = (p: ProblemSummary): ProblemSummary => ({ ...p, availableInLanguage: false });

  it('skip a problem the language does not offer when choosing what to solve next', () => {
    const topics = [topic('t', [notInLanguage(problem('java-only')), problem('offered')])];
    expect(nextProblem(topics)?.problem.slug).toBe('offered');
  });

  it('skip a problem the language does not offer when choosing what to try again', () => {
    const topics = [topic('t', [notInLanguage(problem('java-only', 'attempted', 'easy', '2026-12-02T10:00:00Z'))])];
    expect(tryAgain(topics)).toBeUndefined();
  });
});

describe('the problem to try again', () => {
  it('is the attempted problem worked on most recently, other than the next one', () => {
    expect(tryAgain(TOPICS, 'group-anagrams')?.problem.slug).toBe('same-tree');
    expect(tryAgain(TOPICS, 'same-tree')?.problem.slug).toBe('group-anagrams');
  });

  it('is missing when nothing else was attempted', () => {
    expect(tryAgain([topic('t', [problem('a', 'attempted')])], 'a')).toBeUndefined();
  });
});

describe('the problems shown in the table', () => {
  it('shows one topic, even when nothing in it matches', () => {
    expect(visibleTopics(TOPICS, filters({ topic: 'trees' })).map((t) => t.problems.length)).toEqual([2]);
    expect(visibleTopics(TOPICS, filters({ topic: 'trees', difficulty: 'medium' }))).toEqual([{ ...TOPICS[1], problems: [] }]);
  });

  it('shows every topic with a match when all topics are chosen', () => {
    const shown = visibleTopics(TOPICS, filters({ difficulty: 'hard' }));
    expect(shown.map((t) => t.id)).toEqual(['trees']);
    expect(shown[0].problems.map((p) => p.slug)).toEqual(['max-path-sum']);
  });

  it('filters by status and by words in the title', () => {
    expect(visibleTopics(TOPICS, filters({ status: 'attempted' })).flatMap((t) => t.problems.map((p) => p.slug))).toEqual([
      'group-anagrams',
      'same-tree',
    ]);
    expect(visibleTopics(TOPICS, filters({ query: '  SAME ' })).flatMap((t) => t.problems.map((p) => p.slug))).toEqual(['same-tree']);
  });
});

describe('a topic named in the address', () => {
  it('is kept only when it exists', () => {
    expect(knownTopic(TOPICS, 'trees')).toBe('trees');
    expect(knownTopic(TOPICS, ALL_TOPICS)).toBe(ALL_TOPICS);
    expect(knownTopic(TOPICS, 'arrays-hashing')).toBeUndefined();
    expect(knownTopic(TOPICS, null)).toBeUndefined();
  });
});

describe('when a problem was last worked on', () => {
  const now = new Date(2026, 11, 2, 18, 0);

  it('counts days by the calendar', () => {
    expect(workedOn(new Date(2026, 11, 2, 0, 5).toISOString(), now)).toBe('Today');
    expect(workedOn(new Date(2026, 11, 1, 23, 50).toISOString(), now)).toBe('Yesterday');
    expect(workedOn(new Date(2026, 10, 28, 12, 0).toISOString(), now)).toBe('4 days ago');
  });

  it('gives a date after a week, with the year only when it differs', () => {
    expect(workedOn(new Date(2026, 10, 12).toISOString(), now)).toMatch(/12/);
    expect(workedOn(new Date(2026, 10, 12).toISOString(), now)).not.toMatch(/2026/);
    expect(workedOn(new Date(2025, 10, 12).toISOString(), now)).toMatch(/2025/);
  });

  it('says nothing for a problem never worked on or a damaged time', () => {
    expect(workedOn(null, now)).toBe('');
    expect(workedOn('not a time', now)).toBe('');
  });
});
