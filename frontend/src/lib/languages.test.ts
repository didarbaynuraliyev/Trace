import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { languageFor, offeredLanguages, preferredLanguage, rememberLanguage, roleLanguage } from './languages';

const role = (id: string) => JSON.stringify({ id, level: 'senior', chosen: '2026-12-01T09:00:00.000Z' });

describe('the language of the role chosen in Hone', () => {
  it('follows each role', () => {
    expect(roleLanguage(role('java-backend'))).toBe('java');
    expect(roleLanguage(role('python-backend'))).toBe('python');
    expect(roleLanguage(role('csharp-backend'))).toBe('csharp');
    expect(roleLanguage(role('frontend'))).toBe('typescript');
    expect(roleLanguage(role('data-science'))).toBe('python');
  });

  it('is missing when no role is chosen, the role is unknown, or the value is damaged', () => {
    expect(roleLanguage(null)).toBeNull();
    expect(roleLanguage(role('cobol-backend'))).toBeNull();
    expect(roleLanguage('{"id":')).toBeNull();
    expect(roleLanguage('"python-backend"')).toBeNull();
  });
});

describe('the language a problem opens in', () => {
  it('is Java when nothing is known', () => {
    expect(preferredLanguage(null, null)).toBe('java');
  });

  it('is the Hone role’s language until a language is picked here', () => {
    expect(preferredLanguage(null, role('frontend'))).toBe('typescript');
  });

  it('is the language picked here while the Hone role stays the same', () => {
    const picked = JSON.stringify({ language: 'csharp', role: 'python-backend' });
    expect(preferredLanguage(picked, role('python-backend'))).toBe('csharp');
  });

  it('follows the Hone role again once the role changes', () => {
    const picked = JSON.stringify({ language: 'csharp', role: 'python-backend' });
    expect(preferredLanguage(picked, role('frontend'))).toBe('typescript');
  });

  it('keeps a pick made before any role was chosen until one is', () => {
    const picked = JSON.stringify({ language: 'python', role: null });
    expect(preferredLanguage(picked, null)).toBe('python');
    expect(preferredLanguage(picked, role('csharp-backend'))).toBe('csharp');
  });

  it('ignores a damaged pick', () => {
    expect(preferredLanguage('{"language":"cobol","role":null}', role('frontend'))).toBe('typescript');
    expect(preferredLanguage('not json', null)).toBe('java');
  });

  it('is Java when the problem does not offer the preferred language', () => {
    expect(languageFor('python', ['java', 'python'])).toBe('python');
    expect(languageFor('python', ['java'])).toBe('java');
  });
});

describe('remembering a language picked here', () => {
  const items = new Map<string, string>();

  beforeEach(() => {
    items.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens the next problem in the picked language', () => {
    items.set('hone.direction', role('java-backend'));

    rememberLanguage('python');

    expect(preferredLanguage()).toBe('python');
    expect(JSON.parse(items.get('trace.language') ?? 'null')).toEqual({ language: 'python', role: 'java-backend' });
  });
});

describe('the languages a problem offers', () => {
  it('lists them in a fixed order with their names and files', () => {
    expect(offeredLanguages(['typescript', 'java', 'csharp'])).toEqual([
      { id: 'java', name: 'Java', file: 'Solution.java', editor: 'java' },
      { id: 'csharp', name: 'C#', file: 'Solution.cs', editor: 'csharp' },
      { id: 'typescript', name: 'TypeScript', file: 'solution.ts', editor: 'typescript' },
    ]);
  });

  it('skips ids it does not know', () => {
    expect(offeredLanguages(['java', 'cobol']).map((l) => l.id)).toEqual(['java']);
  });
});
