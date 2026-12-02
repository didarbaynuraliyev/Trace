import { describe, expect, it } from 'vitest';
import { localDay, readDue } from './honeDue';

describe('the review count shared by Hone', () => {
  const today = localDay(new Date(2026, 11, 2));

  it('names days the way Hone does', () => {
    expect(today).toBe('2026-12-02');
  });

  it('shows today’s count', () => {
    expect(readDue('{"day":"2026-12-02","count":3}', today)).toBe(3);
  });

  it('shows nothing for a count from another day, a zero, or anything damaged', () => {
    expect(readDue('{"day":"2026-12-01","count":3}', today)).toBe(0);
    expect(readDue('{"day":"2026-12-02","count":0}', today)).toBe(0);
    expect(readDue('{"day":"2026-12-02","count":"3"}', today)).toBe(0);
    expect(readDue('not json', today)).toBe(0);
    expect(readDue(null, today)).toBe(0);
  });
});
