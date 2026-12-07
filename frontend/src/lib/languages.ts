import { readStored, writeStored } from './storage';

export type LanguageId = 'java' | 'python' | 'csharp' | 'typescript';

export interface LanguageInfo {
  id: LanguageId;
  name: string;
  file: string;
  editor: string;
}

export const LANGUAGES: LanguageInfo[] = [
  { id: 'java', name: 'Java', file: 'Solution.java', editor: 'java' },
  { id: 'python', name: 'Python', file: 'solution.py', editor: 'python' },
  { id: 'csharp', name: 'C#', file: 'Solution.cs', editor: 'csharp' },
  { id: 'typescript', name: 'TypeScript', file: 'solution.ts', editor: 'typescript' },
];

export const DEFAULT_LANGUAGE: LanguageId = 'java';

const ROLE_KEY = 'hone.direction';
const CHOICE_KEY = 'trace.language';

const ROLE_LANGUAGE: Record<string, LanguageId> = {
  'java-backend': 'java',
  'python-backend': 'python',
  'csharp-backend': 'csharp',
  frontend: 'typescript',
  'data-science': 'python',
};

export const isLanguageId = (value: unknown): value is LanguageId => LANGUAGES.some((l) => l.id === value);

export const languageInfo = (id: LanguageId): LanguageInfo => LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0];

export const languageName = (id: LanguageId) => languageInfo(id).name;

function parse(raw: string | null): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(raw ?? 'null');
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function roleOf(raw: string | null): string | null {
  const id = parse(raw)?.id;
  return typeof id === 'string' && Object.hasOwn(ROLE_LANGUAGE, id) ? id : null;
}

export function roleLanguage(raw: string | null): LanguageId | null {
  const role = roleOf(raw);
  return role ? ROLE_LANGUAGE[role] : null;
}

export function preferredLanguage(choice = readStored(CHOICE_KEY), role = readStored(ROLE_KEY)): LanguageId {
  const picked = parse(choice);
  const currentRole = roleOf(role);
  const pickedRole = typeof picked?.role === 'string' ? picked.role : null;
  if (picked && isLanguageId(picked.language) && pickedRole === currentRole) return picked.language;
  return roleLanguage(role) ?? DEFAULT_LANGUAGE;
}

export function rememberLanguage(language: LanguageId, role = readStored(ROLE_KEY)): void {
  writeStored(CHOICE_KEY, JSON.stringify({ language, role: roleOf(role) }));
}

export function languageFor(wanted: LanguageId, offered: readonly string[]): LanguageId {
  return offered.includes(wanted) ? wanted : DEFAULT_LANGUAGE;
}

export function offeredLanguages(offered: readonly string[]): LanguageInfo[] {
  return LANGUAGES.filter((l) => offered.includes(l.id));
}
