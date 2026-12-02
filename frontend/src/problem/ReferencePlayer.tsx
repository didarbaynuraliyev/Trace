import { useEffect, useMemo, useState } from 'react';
import type { Json } from '../api/types';
import { ErrorBox, Spinner } from '../components/ui';
import type { TraceFn } from '../viz/api';
import { loadTrace } from '../viz/registry';
import { framesUntil, runTrace } from '../viz/run';
import { Player } from '../viz/view/Player';

export function ReferencePlayer({
  slug,
  approach,
  input,
  code,
  until,
  autoPlay = false,
  title,
}: {
  slug: string;
  approach?: string;
  input: Record<string, Json>;
  code?: string;
  until?: string | null;
  autoPlay?: boolean;
  title?: string;
}) {
  const [trace, setTrace] = useState<TraceFn<unknown> | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    setTrace(undefined);
    loadTrace(slug, approach)
      .then((fn) => !cancelled && setTrace(() => fn))
      .catch(() => !cancelled && setTrace(null));
    return () => {
      cancelled = true;
    };
  }, [slug, approach]);

  const inputKey = JSON.stringify(input);
  const run = useMemo(() => (trace ? runTrace(trace, JSON.parse(inputKey) as unknown) : null), [trace, inputKey]);
  const frames = useMemo(() => {
    if (!run) return [];
    return until === undefined ? run.frames : framesUntil(run.frames, until);
  }, [run, until]);

  if (trace === undefined) return <Spinner label="Preparing the animation" />;
  if (trace === null) {
    return (
      <p className="text-sm text-fg-3">
        This animation is not in the current build of the app. Stop Trace and start it again with{' '}
        <code className="font-mono text-fg-2">./trace.sh</code>, which rebuilds when problems have changed.
      </p>
    );
  }
  if (run?.error) return <ErrorBox message={errorMessage(run.error)} />;
  const footer = run?.truncated
    ? 'This input is too big to animate in full, so the animation stopped early and shows no final answer. Try a smaller input.'
    : undefined;
  return <Player frames={frames} code={code} autoPlay={autoPlay} title={title} footer={footer} />;
}

function errorMessage(error: string): string {
  if (/call stack|too much recursion/i.test(error)) {
    return 'This input makes the animation recurse too deeply to draw. Try a smaller input; the Java judge itself handles it fine.';
  }
  return `The animation cannot run on this input: ${error}. Check that it follows the constraints.`;
}
