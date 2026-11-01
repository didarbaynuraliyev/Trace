import { describe, expect, it } from 'vitest';
import { isDarkTheme, parseThemeChoice, resolveTheme } from './theme';

describe('parseThemeChoice', () => {
  it('keeps a known choice', () => {
    expect(parseThemeChoice('ember')).toBe('ember');
    expect(parseThemeChoice('auto')).toBe('auto');
  });

  it('maps the old dark and light themes to their softer replacements', () => {
    expect(parseThemeChoice('dark')).toBe('dusk');
    expect(parseThemeChoice('light')).toBe('paper');
  });

  it('falls back to auto for missing or unknown values', () => {
    expect(parseThemeChoice(null)).toBe('auto');
    expect(parseThemeChoice('neon')).toBe('auto');
    expect(parseThemeChoice('toString')).toBe('auto');
  });
});

describe('resolveTheme', () => {
  it('follows the system appearance on auto', () => {
    expect(resolveTheme('auto', true)).toBe('dusk');
    expect(resolveTheme('auto', false)).toBe('paper');
  });

  it('ignores the system appearance for a fixed choice', () => {
    expect(resolveTheme('ember', false)).toBe('ember');
    expect(resolveTheme('paper', true)).toBe('paper');
  });
});

describe('isDarkTheme', () => {
  it('treats only paper as light', () => {
    expect(isDarkTheme('paper')).toBe(false);
    expect(isDarkTheme('dusk')).toBe(true);
    expect(isDarkTheme('ember')).toBe(true);
  });
});
