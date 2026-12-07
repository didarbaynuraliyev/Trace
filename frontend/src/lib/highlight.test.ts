import { describe, expect, it } from 'vitest';
import { tokenizeLine, type Token } from './highlight';

const kinds = (tokens: Token[]) => tokens.filter((t) => t.kind !== 'plain').map((t) => [t.kind, t.text]);

describe('highlighting Java', () => {
  it('works as before when no language is given', () => {
    expect(kinds(tokenizeLine('public int[] twoSum(int[] nums) { return null; } // done'))).toEqual([
      ['kw', 'public'],
      ['kw', 'int'],
      ['kw', 'int'],
      ['kw', 'return'],
      ['kw', 'null'],
      ['comment', '// done'],
    ]);
  });

  it('marks types, strings and numbers', () => {
    expect(kinds(tokenizeLine('Map<String, Integer> seen = new HashMap<>(16); String s = "a";', 'java'))).toEqual([
      ['type', 'Map'],
      ['type', 'String'],
      ['type', 'Integer'],
      ['kw', 'new'],
      ['type', 'HashMap'],
      ['num', '16'],
      ['type', 'String'],
      ['str', '"a"'],
    ]);
  });
});

describe('highlighting Python', () => {
  it('knows its keywords and its comments', () => {
    expect(kinds(tokenizeLine('def two_sum(self, nums: list[int]) -> None:  # one pass', 'python'))).toEqual([
      ['kw', 'def'],
      ['kw', 'self'],
      ['kw', 'None'],
      ['comment', '# one pass'],
    ]);
  });

  it('does not treat a Java comment as one', () => {
    expect(kinds(tokenizeLine('x = a // b', 'python'))).toEqual([]);
  });

  it('reads prefixed strings', () => {
    expect(kinds(tokenizeLine("print(f'{x}')", 'python'))).toEqual([['str', "f'{x}'"]]);
  });
});

describe('highlighting C#', () => {
  it('knows its keywords and verbatim strings', () => {
    expect(kinds(tokenizeLine('foreach (var item in items) Console.Write(@"c:\\x");', 'csharp'))).toEqual([
      ['kw', 'foreach'],
      ['kw', 'var'],
      ['kw', 'in'],
      ['type', 'Console'],
      ['str', '@"c:\\x"'],
    ]);
  });

  it('leaves method names plain although they start with a capital', () => {
    expect(kinds(tokenizeLine('public IList<int> TwoSum(int[] nums) {', 'csharp'))).toEqual([
      ['kw', 'public'],
      ['type', 'IList'],
      ['kw', 'int'],
      ['kw', 'int'],
    ]);
  });
});

describe('highlighting TypeScript', () => {
  it('knows its keywords and template strings', () => {
    expect(kinds(tokenizeLine('const seen = new Map<number, number>(); let s = `${a}`;', 'typescript'))).toEqual([
      ['kw', 'const'],
      ['kw', 'new'],
      ['type', 'Map'],
      ['kw', 'number'],
      ['kw', 'number'],
      ['kw', 'let'],
      ['str', '`${a}`'],
    ]);
  });

  it('does not treat a Python comment as one', () => {
    expect(kinds(tokenizeLine('#count = 1', 'typescript'))).toEqual([['num', '1']]);
  });
});
