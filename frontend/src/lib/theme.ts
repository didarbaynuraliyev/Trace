import { useSyncExternalStore } from 'react';
import { readStored, writeStored } from './storage';

export type Theme = 'paper' | 'dusk' | 'ember';
export type ThemeChoice = Theme | 'auto';

export const THEME_CHOICES: readonly { id: ThemeChoice; label: string; hint: string }[] = [
  { id: 'auto', label: 'Auto', hint: 'Paper by day, Dusk at night, following macOS' },
  { id: 'paper', label: 'Paper', hint: 'Warm light for bright rooms and daytime' },
  { id: 'dusk', label: 'Dusk', hint: 'Soft slate dark for evenings and dim rooms' },
  { id: 'ember', label: 'Ember', hint: 'Warm dark with less blue for late nights' },
];

const KEY = 'trace.theme';
const LEGACY: Record<string, ThemeChoice> = { dark: 'dusk', light: 'paper' };
const DARK_QUERY = '(prefers-color-scheme: dark)';
const listeners = new Set<() => void>();

export function parseThemeChoice(value: string | null): ThemeChoice {
  if (value !== null && Object.hasOwn(LEGACY, value)) return LEGACY[value];
  return THEME_CHOICES.find((c) => c.id === value)?.id ?? 'auto';
}

export function resolveTheme(choice: ThemeChoice, systemDark: boolean): Theme {
  if (choice !== 'auto') return choice;
  return systemDark ? 'dusk' : 'paper';
}

export function isDarkTheme(theme: Theme): boolean {
  return theme !== 'paper';
}

let choice: ThemeChoice = parseThemeChoice(readStored(KEY));

function apply(): void {
  document.documentElement.dataset.theme = resolveTheme(choice, window.matchMedia(DARK_QUERY).matches);
  listeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
  window.matchMedia(DARK_QUERY).addEventListener('change', () => choice === 'auto' && apply());
  apply();
}

export function setThemeChoice(next: ThemeChoice): void {
  choice = next;
  writeStored(KEY, next);
  apply();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const currentChoice = () => choice;
const currentTheme = () => (document.documentElement.dataset.theme as Theme | undefined) ?? 'dusk';

export function useTheme(): [Theme, ThemeChoice, (next: ThemeChoice) => void] {
  const theme = useSyncExternalStore(subscribe, currentTheme);
  const selected = useSyncExternalStore(subscribe, currentChoice);
  return [theme, selected, setThemeChoice];
}

export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
