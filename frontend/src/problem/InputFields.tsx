import type { Json, Param } from '../api/types';
import { formatJson } from '../lib/format';

export type DraftInput = Record<string, string>;

export function draftFrom(input: Record<string, Json>): DraftInput {
  return Object.fromEntries(Object.entries(input).map(([k, v]) => [k, JSON.stringify(v)]));
}

export function parseDraft(draft: DraftInput, params: Param[]): { value: Record<string, Json> | null; error: string | null } {
  const value: Record<string, Json> = {};
  for (const p of params) {
    const text = (draft[p.name] ?? '').trim();
    if (!text) return { value: null, error: `Enter a value for ${p.name}` };
    try {
      value[p.name] = JSON.parse(text) as Json;
    } catch {
      return { value: null, error: `${p.name} is not valid JSON (strings need double quotes)` };
    }
  }
  return { value, error: null };
}

export function InputFields({
  params,
  draft,
  onChange,
  idPrefix,
}: {
  params: Param[];
  draft: DraftInput;
  onChange: (draft: DraftInput) => void;
  idPrefix: string;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      {params.map((p) => (
        <label key={p.name} htmlFor={`${idPrefix}-${p.name}`} className="flex flex-col gap-1">
          <span className="font-mono text-[11px] text-fg-3">
            {p.name} <span className="text-fg-3/70">({p.type})</span>
          </span>
          <textarea
            id={`${idPrefix}-${p.name}`}
            value={draft[p.name] ?? ''}
            onChange={(e) => onChange({ ...draft, [p.name]: e.target.value.slice(0, 20_000) })}
            rows={1}
            spellCheck={false}
            className="min-h-9 resize-y rounded-md border border-line bg-panel-2 px-2.5 py-1.5 font-mono text-[12.5px] text-fg"
          />
        </label>
      ))}
    </div>
  );
}

export function InputView({ input }: { input: Record<string, Json> }) {
  return (
    <div className="flex flex-col gap-1.5">
      {Object.entries(input).map(([name, value]) => (
        <div key={name} className="rounded-md bg-panel-2 px-2.5 py-1.5 font-mono text-[12.5px]">
          <span className="text-fg-3">{name} = </span>
          <span className="break-all text-fg">{formatJson(value, 2000)}</span>
        </div>
      ))}
    </div>
  );
}
