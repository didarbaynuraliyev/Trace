import { api } from '../api/client';
import type { LanguageId } from '../lib/languages';
import { Button, ErrorBox, Spinner } from '../components/ui';
import { formatWhen, isGood, PROJECT_STATUS_LABEL, STATUS_LABEL } from '../lib/format';
import { useAsync } from '../lib/useAsync';

export function SubmissionsTab({
  slug,
  language,
  version,
  onLoad,
  isProject = false,
}: {
  slug: string;
  language: LanguageId;
  version: number;
  onLoad: (code: string) => void;
  isProject?: boolean;
}) {
  const attempts = useAsync(() => api.attempts(slug, language), [slug, language, version]);
  const labels = isProject ? PROJECT_STATUS_LABEL : STATUS_LABEL;

  if (attempts.loading && !attempts.data) return <Spinner label="Loading submissions" />;
  if (attempts.error) return <ErrorBox message={attempts.error} onRetry={attempts.reload} />;
  if (!attempts.data?.length) {
    return <p className="text-sm text-fg-3">No submissions yet. Submit with ⌘/Ctrl + Enter.</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {attempts.data.map((a) => (
        <li key={a.id} className="flex items-center gap-3 rounded-xl border border-line bg-panel px-3.5 py-2.5">
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-semibold ${isGood(a.status) ? 'text-found' : 'text-bad'}`}>
              {labels[a.status] ?? a.status}
            </p>
            <p className="font-mono text-xs text-fg-3">
              {a.passed ?? 0} of {a.total ?? 0} tests, {a.runtimeMs?.toFixed(1) ?? '–'} ms,{' '}
              <time dateTime={a.createdAt}>{formatWhen(a.createdAt)}</time>
            </p>
          </div>
          <Button onClick={() => onLoad(a.code)}>{isProject ? 'Load files' : 'Load code'}</Button>
        </li>
      ))}
    </ul>
  );
}
