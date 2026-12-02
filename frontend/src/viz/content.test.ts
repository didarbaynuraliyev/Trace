import { describe, expect, it } from 'vitest';
import type { TraceFn } from './api';
import { normalize } from './compare';
import { runTrace } from './run';

interface TestCase {
  input: Record<string, unknown>;
  expected?: unknown;
  explanation?: string;
}
interface TestsFile {
  examples: TestCase[];
  hidden?: TestCase[];
}
interface ApproachMeta {
  id: string;
  title?: string;
  time?: string;
  space?: string;
  tle?: boolean;
  oom?: boolean;
  verdict?: string;
}
interface Meta {
  kind?: string;
  compare?: string;
  approaches?: ApproachMeta[];
  best?: { title?: string; why?: string };
}
interface Hint {
  title: string;
  body: string;
  visual?: { example?: number; until?: string; caption?: string };
}

const root = '../../../content/problems/';
const traces = import.meta.glob<{ default: TraceFn<unknown> }>('../../../content/problems/*/trace.ts', { eager: true });
const tests = import.meta.glob<TestsFile>('../../../content/problems/*/tests.json', { eager: true, import: 'default' });
const metas = import.meta.glob<Meta>('../../../content/problems/*/meta.json', { eager: true, import: 'default' });
const hints = import.meta.glob<Hint[]>('../../../content/problems/*/hints.json', { eager: true, import: 'default' });
const texts = import.meta.glob<string>(
  ['../../../content/problems/*/Solution.java', '../../../content/problems/*/problem.md', '../../../content/problems/*/solution.md'],
  { eager: true, query: '?raw', import: 'default' },
);

const projectSources = import.meta.glob<string>(
  ['../../../content/problems/*/starter/*.java', '../../../content/problems/*/tests/*.java', '../../../content/problems/*/solution/*.java', '../../../content/problems/*/hidden/*.java'],
  { eager: true, query: '?raw', import: 'default' },
);

const approachTraces = import.meta.glob<{ default: TraceFn<unknown> }>('../../../content/problems/*/approaches/*/trace.ts', {
  eager: true,
});
const approachTexts = import.meta.glob<string>(
  ['../../../content/problems/*/approaches/*/Solution.java', '../../../content/problems/*/approaches/*/explanation.md'],
  { eager: true, query: '?raw', import: 'default' },
);

const slugs = Object.keys(metas).map((path) => path.slice(root.length).split('/')[0]);
const only = process.env.SLUG;

for (const slug of slugs.filter((s) => !only || s === only)) {
  const dir = `${root}${slug}/`;
  if (metas[dir + 'meta.json']?.kind === 'project') {
    describeProject(slug, dir);
    continue;
  }
  describe(slug, () => {
    it('has every content file', () => {
      for (const file of ['trace.ts', 'tests.json', 'hints.json', 'Solution.java', 'problem.md', 'solution.md']) {
        const present = file === 'trace.ts' ? dir + file in traces
          : file === 'tests.json' ? dir + file in tests
            : file === 'hints.json' ? dir + file in hints
              : dir + file in texts;
        expect(present, `${slug}/${file} is missing`).toBe(true);
      }
    });

    const trace = traces[dir + 'trace.ts']?.default;
    const file = tests[dir + 'tests.json'];
    if (!trace || !file) return;
    const mode = metas[dir + 'meta.json']?.compare;
    const lines = (texts[dir + 'Solution.java'] ?? '').split('\n').length;
    const cases = [...file.examples, ...(file.hidden ?? [])].filter((c) => 'expected' in c);

    cases.forEach((c, index) => {
      it(`trace answers case ${index + 1} like the reference`, () => {
        const run = runTrace(trace, c.input);
        expect(run.error).toBeNull();
        expect(run.truncated).toBe(false);
        expect(run.frames.length).toBeGreaterThan(1);
        expect(normalize(run.result, mode)).toEqual(normalize(c.expected, mode));
        for (const frame of run.frames) {
          if (frame.line !== null) expect(frame.line, frame.note).toBeGreaterThanOrEqual(1);
          if (frame.line !== null) expect(frame.line, frame.note).toBeLessThanOrEqual(lines);
        }
      });
    });

    it('stops visual hints at a labelled frame', () => {
      for (const hint of hints[dir + 'hints.json'] ?? []) {
        if (!hint.visual) continue;
        const example = file.examples[hint.visual.example ?? 0];
        expect(example, 'visual hint points at a missing example').toBeDefined();
        const labels = runTrace(trace, example.input).frames.map((f) => f.label);
        expect(labels, `no frame labelled "${hint.visual.until}"`).toContain(hint.visual.until);
      }
    });

    it('keeps example animations short enough to watch', () => {
      for (const example of file.examples) {
        expect(runTrace(trace, example.input).frames.length).toBeLessThanOrEqual(400);
      }
    });

    describeApproaches(slug, dir, metas[dir + 'meta.json'] ?? {}, file);
  });
}

describe('approach folders', () => {
  it('belong to an approach listed in meta.json', () => {
    for (const path of [...Object.keys(approachTraces), ...Object.keys(approachTexts)]) {
      const [slug, , id] = path.slice(root.length).split('/');
      const listed = metas[`${root}${slug}/meta.json`]?.approaches?.some((a) => a.id === id);
      expect(listed, `${slug}/approaches/${id} is not listed in meta.json`).toBe(true);
    }
  });
});

function describeProject(slug: string, dir: string) {
  const names = (folder: string) =>
    Object.keys(projectSources)
      .filter((path) => path.startsWith(`${dir}${folder}/`))
      .map((path) => path.slice(`${dir}${folder}/`.length))
      .sort();

  describe(slug, () => {
    it('has every project file', () => {
      for (const file of ['hints.json', 'problem.md', 'solution.md']) {
        const present = file === 'hints.json' ? dir + file in hints : dir + file in texts;
        expect(present, `${slug}/${file} is missing`).toBe(true);
      }
      expect(names('starter').length, `${slug}/starter is empty`).toBeGreaterThan(0);
      expect(names('tests').some((n) => n.endsWith('Test.java')), `${slug}/tests has no test class`).toBe(true);
      expect(names('solution'), `${slug}/solution must hold the starter files`).toEqual(names('starter'));
    });

    it('keeps file names unique across starter, tests and hidden', () => {
      const all = [...names('starter'), ...names('tests'), ...names('hidden')];
      expect(new Set(all).size).toBe(all.length);
    });

    it('has no trace or tests.json, which only function problems use', () => {
      expect(dir + 'trace.ts' in traces).toBe(false);
      expect(dir + 'tests.json' in tests).toBe(false);
    });
  });
}

function describeApproaches(slug: string, dir: string, meta: Meta, file: TestsFile) {
  const approaches = meta.approaches ?? [];
  if (approaches.length === 0) return;

  it('says which approach is best and why', () => {
    expect(meta.best?.title, `${slug}: best.title is missing`).toBeTruthy();
    expect(meta.best?.why, `${slug}: best.why is missing`).toBeTruthy();
  });

  for (const approach of approaches) {
    const base = `${dir}approaches/${approach.id}/`;
    it(`approach ${approach.id} has its files and verdict`, () => {
      for (const field of ['title', 'time', 'space', 'verdict'] as const) {
        expect(approach[field], `${slug}/${approach.id}: ${field} is missing`).toBeTruthy();
      }
      expect(approach.tle && approach.oom, `${slug}/${approach.id}: tle and oom can't both be true`).toBeFalsy();
      expect(base + 'trace.ts' in approachTraces, `${slug}/${approach.id}/trace.ts is missing`).toBe(true);
      for (const name of ['Solution.java', 'explanation.md']) {
        expect(base + name in approachTexts, `${slug}/${approach.id}/${name} is missing`).toBe(true);
      }
    });

    const trace = approachTraces[base + 'trace.ts']?.default;
    if (!trace) continue;
    const lines = (approachTexts[base + 'Solution.java'] ?? '').split('\n').length;
    file.examples.forEach((example, index) => {
      it(`approach ${approach.id} answers example ${index + 1} like the reference`, () => {
        const run = runTrace(trace, example.input);
        expect(run.error).toBeNull();
        expect(run.truncated).toBe(false);
        expect(run.frames.length).toBeGreaterThan(1);
        expect(run.frames.length).toBeLessThanOrEqual(400);
        expect(normalize(run.result, meta.compare)).toEqual(normalize(example.expected, meta.compare));
        for (const frame of run.frames) {
          if (frame.line !== null) expect(frame.line, frame.note).toBeGreaterThanOrEqual(1);
          if (frame.line !== null) expect(frame.line, frame.note).toBeLessThanOrEqual(lines);
        }
      });
    });
  }
}
