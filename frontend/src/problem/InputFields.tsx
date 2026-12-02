import type { Json, Param } from '../api/types';
import { formatJson } from '../lib/format';

export const NO_PARAMS: Param[] = [];

export type DraftInput = Record<string, string>;

const MAX_INPUT_CHARS = 20_000;

export function draftFrom(input: Record<string, Json>): DraftInput {
  return Object.fromEntries(Object.entries(input).map(([k, v]) => [k, JSON.stringify(v)]));
}

export function parseDraft(draft: DraftInput, params: Param[]): { value: Record<string, Json> | null; error: string | null } {
  const value: Record<string, Json> = {};
  for (const p of params) {
    const text = (draft[p.name] ?? '').trim();
    if (!text) return { value: null, error: `Enter a value for ${p.name}` };
    if (text.length > MAX_INPUT_CHARS) {
      const size = text.length.toLocaleString('en-US');
      return { value: null, error: `${p.name} is too long: ${size} characters, and the limit is 20,000. Try a smaller input.` };
    }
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
          <span className="font-mono text-xs text-fg-3">
            {p.name} <span className="text-fg-3/70">({p.type})</span>
          </span>
          <textarea
            id={`${idPrefix}-${p.name}`}
            value={draft[p.name] ?? ''}
            onChange={(e) => onChange({ ...draft, [p.name]: e.target.value })}
            rows={1}
            spellCheck={false}
            className="min-h-9 resize-y rounded-md border border-line bg-panel-2 px-2.5 py-1.5 font-mono text-xs text-fg"
          />
        </label>
      ))}
    </div>
  );
}

function isOperations(input: Record<string, Json>): input is { ops: string[]; args: Json[][] } {
  return Array.isArray(input.ops) && Array.isArray(input.args) && Object.keys(input).length === 2;
}

function OperationsTable({ ops, args, outputs }: { ops: string[]; args: Json[][]; outputs?: Json }) {
  const results = Array.isArray(outputs) ? outputs : null;
  return (
    <div className="overflow-x-auto rounded-md bg-panel-2">
      <table className="w-full font-mono text-xs">
        <thead>
          <tr className="text-left text-xs text-fg-3">
            <th scope="col" className="px-2.5 py-1.5 font-normal">#</th>
            <th scope="col" className="px-2.5 py-1.5 font-normal">call</th>
            {results && <th scope="col" className="px-2.5 py-1.5 font-normal">returns</th>}
          </tr>
        </thead>
        <tbody>
          {ops.map((op, i) => (
            <tr key={i} className="border-t border-line">
              <td className="px-2.5 py-1 text-fg-3">{i + 1}</td>
              <td className="px-2.5 py-1 text-fg">
                {i === 0 ? 'new ' : ''}
                {op}({(args[i] ?? []).map((a) => formatJson(a, 200)).join(', ')})
              </td>
              {results && <td className="px-2.5 py-1 text-fg-2">{results[i] === null ? '—' : formatJson(results[i], 200)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function InputView({ input, outputs }: { input: Record<string, Json>; outputs?: Json }) {
  if (isOperations(input)) return <OperationsTable ops={input.ops} args={input.args} outputs={outputs} />;
  return (
    <div className="flex flex-col gap-1.5">
      {Object.entries(input).map(([name, value]) => (
        <div key={name} className="rounded-md bg-panel-2 px-2.5 py-1.5 font-mono text-xs">
          <span className="text-fg-3">{name} = </span>
          <span className="break-all text-fg">{formatJson(value, 2000)}</span>
        </div>
      ))}
    </div>
  );
}
