import type { ProblemDetail } from '../api/types';
import { Icon } from '../components/Icon';
import { Markdown } from '../components/Markdown';
import { DifficultyBadge, StatusIcon } from '../components/ui';
import { formatJson } from '../lib/format';
import type { Progress } from '../api/types';
import { InputView } from './InputFields';

export function DescriptionTab({ problem, progress }: { problem: ProblemDetail; progress: Progress | null }) {
  return (
    <article className="flex flex-col gap-5">
      <header>
        <p className="font-mono text-[11px] text-fg-3">{problem.categoryTitle}</p>
        <h1 className="mt-1 flex items-center gap-2.5 text-xl font-semibold tracking-tight">
          {progress && <StatusIcon status={progress.status} clean={progress.solvedClean} />}
          {problem.number}. {problem.title}
        </h1>
        <div className="mt-2 flex items-center gap-3 text-xs">
          <DifficultyBadge difficulty={problem.difficulty} />
          <a
            href={problem.leetcodeUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 text-fg-3 hover:text-fg"
          >
            Original on LeetCode <Icon name="external" size={12} />
          </a>
        </div>
      </header>

      <Markdown>{problem.statement}</Markdown>

      <section aria-label="Examples" className="flex flex-col gap-3">
        {problem.examples.map((example, index) => (
          <div key={index} className="rounded-xl border border-line bg-panel p-3.5">
            <h3 className="mb-2 text-[13px] font-semibold">Example {index + 1}</h3>
            {problem.kind === 'design' ? (
              <InputView input={example.input} outputs={example.expected} />
            ) : (
              <>
                <InputView input={example.input} />
                <p className="mt-2 font-mono text-[12.5px]">
                  <span className="text-fg-3">Output: </span>
                  <span className="text-fg">{formatJson(example.expected, 2000)}</span>
                </p>
              </>
            )}
            {example.explanation && <p className="mt-1.5 text-[13px] text-fg-2">{example.explanation}</p>}
          </div>
        ))}
      </section>
    </article>
  );
}
