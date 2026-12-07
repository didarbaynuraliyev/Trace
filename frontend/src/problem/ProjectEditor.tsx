import { useEffect, useMemo, useState } from 'react';
import type { JudgeResult, ProblemDetail } from '../api/types';
import { Icon } from '../components/Icon';
import { CodeEditor, type EditorMarker } from '../editor/CodeEditor';
import { readFiles, starterFiles, writeFiles } from '../lib/projectFiles';

export interface FileReveal {
  file: string;
  line: number;
  nonce: number;
}

export function ProjectEditor({
  problem,
  code,
  onChange,
  result,
  onRun,
  onSubmit,
  reveal,
}: {
  problem: ProblemDetail;
  code: string;
  onChange: (code: string) => void;
  result: JudgeResult | null;
  onRun: () => void;
  onSubmit: () => void;
  reveal: FileReveal | null;
}) {
  const starter = useMemo(() => starterFiles(problem), [problem]);
  const files = useMemo(() => readFiles(code, starter), [code, starter]);
  const [active, setActive] = useState(problem.files[0]?.name ?? '');
  const [lineReveal, setLineReveal] = useState<{ line: number; nonce: number } | null>(null);

  useEffect(() => {
    if (!reveal || !problem.files.some((f) => f.name === reveal.file)) return;
    setActive(reveal.file);
    setLineReveal({ line: reveal.line, nonce: reveal.nonce });
  }, [reveal, problem.files]);

  const file = problem.files.find((f) => f.name === active) ?? problem.files[0];
  const markers = useMemo(() => markersFor(result, file?.name ?? ''), [result, file?.name]);
  const failing = useMemo(() => failingFiles(result), [result]);
  if (!file) return <p className="p-4 text-sm text-fg-3">This exercise has no files.</p>;

  return (
    <div className="flex h-full flex-col">
      <div role="tablist" aria-label="Project files" className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-2 py-1.5">
        {problem.files.map((f) => {
          const selected = f.name === file.name;
          return (
            <button
              key={f.name}
              type="button"
              role="tab"
              id={`file-tab-${f.name}`}
              aria-selected={selected}
              aria-controls="project-file-panel"
              onClick={() => setActive(f.name)}
              className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 font-mono text-xs ${
                selected ? 'border-line-strong bg-raised text-fg' : 'border-transparent text-fg-2 hover:border-line'
              }`}
            >
              {!f.editable && <Icon name="lock" size={12} className="text-fg-3" />}
              {f.name}
              {failing.has(f.name) && <span aria-label="has errors" className="size-1.5 rounded-full bg-bad" />}
            </button>
          );
        })}
      </div>
      <div id="project-file-panel" role="tabpanel" aria-labelledby={`file-tab-${file.name}`} className="min-h-0 flex-1">
        <CodeEditor
          path={`file:///${problem.slug}/${file.name}`}
          value={file.editable ? (files[file.name] ?? '') : file.content}
          readOnly={!file.editable}
          language={problem.language}
          onChange={(text) => onChange(writeFiles({ ...files, [file.name]: text }))}
          markers={markers}
          onRun={onRun}
          onSubmit={onSubmit}
          revealLine={lineReveal}
          label={file.editable ? file.name : `${file.name}, read only`}
        />
      </div>
    </div>
  );
}

function markersFor(result: JudgeResult | null, file: string): EditorMarker[] {
  if (!result) return [];
  const compile = (result.compileErrors ?? [])
    .filter((e) => e.file === file)
    .map((e) => ({ line: e.line, column: e.column, message: e.message }));
  const tests = (result.tests ?? [])
    .filter((t) => t.errorFile === file && t.errorLine)
    .map((t) => ({ line: t.errorLine!, message: `${t.label}: ${t.error ?? 'failed'}` }));
  return [...compile, ...tests];
}

function failingFiles(result: JudgeResult | null): Set<string> {
  const names = new Set<string>();
  for (const e of result?.compileErrors ?? []) if (e.file) names.add(e.file);
  for (const t of result?.tests ?? []) if (t.errorFile) names.add(t.errorFile);
  return names;
}
