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
interface Meta {
  compare?: string;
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

const slugs = Object.keys(metas).map((path) => path.slice(root.length).split('/')[0]);
const only = process.env.SLUG;

for (const slug of slugs.filter((s) => !only || s === only)) {
  const dir = `${root}${slug}/`;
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
  });
}
