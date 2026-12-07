import { isLanguageId, languageName, offeredLanguages, type LanguageId } from '../lib/languages';

export function LanguagePicker({
  offered,
  value,
  wanted,
  onChange,
}: {
  offered: readonly string[];
  value: LanguageId;
  wanted: LanguageId;
  onChange: (language: LanguageId) => void;
}) {
  const choices = offeredLanguages(offered);
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {choices.length > 1 ? (
        <label className="inline-flex items-center">
          <span className="sr-only">Language</span>
          <select
            value={value}
            onChange={(e) => isLanguageId(e.target.value) && onChange(e.target.value)}
            className="h-8 rounded-md border border-line-strong bg-raised px-2 font-mono text-xs text-fg"
          >
            {choices.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <span className="font-mono text-xs text-fg-2">{languageName(value)}</span>
      )}
      {wanted !== value && <span className="truncate text-xs text-fg-3 max-sm:hidden">Not in {languageName(wanted)} yet</span>}
    </span>
  );
}
