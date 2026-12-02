import { describe, expect, it } from 'vitest';
import type { ProblemDetail } from '../api/types';
import { initialCode, readFiles, starterCode } from './projectFiles';

const project = {
  kind: 'project',
  starterCode: '',
  files: [
    { name: 'Pool.java', content: 'class Pool {}', editable: true },
    { name: 'Backend.java', content: 'class Backend {}', editable: true },
    { name: 'PoolTest.java', content: 'class PoolTest {}', editable: false },
  ],
} as unknown as ProblemDetail;

describe('readFiles', () => {
  it('keeps saved files and fills the rest from the starter', () => {
    const files = readFiles('{"Pool.java":"class Pool { int n; }","Old.java":"x"}', { 'Pool.java': 'a', 'Backend.java': 'b' });
    expect(files).toEqual({ 'Pool.java': 'class Pool { int n; }', 'Backend.java': 'b' });
  });

  it('falls back to the starter when the saved code is not a file map', () => {
    expect(readFiles('class Solution {}', { 'Pool.java': 'a' })).toEqual({ 'Pool.java': 'a' });
  });
});

describe('initialCode', () => {
  it('builds a project draft from the editable files only', () => {
    expect(JSON.parse(initialCode(project, null))).toEqual({ 'Pool.java': 'class Pool {}', 'Backend.java': 'class Backend {}' });
  });

  it('keeps a function problem draft as it is', () => {
    const problem = { kind: 'function', starterCode: 'class Solution {}', files: [] } as unknown as ProblemDetail;
    expect(initialCode(problem, 'class Solution { int x; }')).toBe('class Solution { int x; }');
    expect(starterCode(problem)).toBe('class Solution {}');
  });
});
