import { useCallback, useState } from 'react';
import type { Progress, ProgressUpdate } from '../api/types';
import { useAutosave } from './useAutosave';

export function NotesTab({ progress, save }: { progress: Progress; save: (update: ProgressUpdate) => Promise<unknown> }) {
  const [notes, setNotes] = useState(progress.notes ?? '');
  const saveNotes = useCallback((next: string) => save({ notes: next }), [save]);
  const { state: status, edit } = useAutosave(saveNotes, 700);

  const label = {
    idle: '',
    saving: 'Saving…',
    saved: 'Saved',
    error: 'Could not save, will retry on next edit',
    'signed-out': 'Sign in to keep your notes',
  }[status];

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor="problem-notes" className="text-xs text-fg-2">
          Your notes: the key insight, mistakes you made, things to revisit.
        </label>
        <span aria-live="polite" className={`text-xs ${status === 'error' ? 'text-bad' : 'text-fg-3'}`}>
          {label}
        </span>
      </div>
      <textarea
        id="problem-notes"
        value={notes}
        onChange={(e) => {
          const next = e.target.value.slice(0, 100_000);
          setNotes(next);
          edit(next);
        }}
        placeholder="e.g. Store value → index before moving on; check the map before inserting."
        className="min-h-64 flex-1 resize-none rounded-xl border border-line bg-panel p-3 text-sm leading-relaxed text-fg placeholder:text-fg-3"
      />
    </div>
  );
}
