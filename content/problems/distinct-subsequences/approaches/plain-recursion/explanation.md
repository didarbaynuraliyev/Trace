## How it works

1. `count(i, j)` is the number of ways `s` from index `i` spells `t` from index `j`.
2. `j == t.length()`: all of `t` is spelled, so return 1. `i == s.length()` with `t` unfinished: return 0.
3. Otherwise skip `s[i]`: `count(i + 1, j)`. If `s[i] == t[j]`, also use it and add `count(i + 1, j + 1)`.
4. The answer is `count(0, 0)`.

## Complexity

- **Time:** O(2^m). Every matching letter splits the search in two, and nothing is remembered. `"banana"` and `"ban"` take 25 calls. On the first stress test, `t`'s 12 a's can be picked from 612 a's in `s` but only 2 ways survive to the end, and it takes about 3.5·10²⁶ calls.
- **Space:** O(m) for the recursion: the first chain of skips goes m + 1 calls deep.

## Compared with the best approach

It's the "skip the letter or use it" idea written down directly. But `count(i, j)` depends only on `i` and `j`, so the same pair is worked out again along every path that reaches it, while there are only (m + 1)·(n + 1) different pairs. The best approach computes each of them once, row by row, in one array of n + 1 counts.
