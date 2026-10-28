## Intuition

Think of the gaps between letters as possible cut points: position `i` sits just after the first `i` letters. Call a position **reachable** if the first `i` letters can be split into words. Position 0 is reachable for free. Position `i` is reachable exactly when some earlier reachable position `j` has a word sitting between `j` and `i`. The answer is whether position `n` is reachable.

How you got to `j` doesn't matter, only that you can. That is what turns an exponential search into a table of `n + 1` yes/no values.

## Brute force: plain recursion, exponential

`canSplit(start)`: if `start == n` return true; otherwise, for every word that matches at `start`, return true if `canSplit(start + word.length)` does.

When the answer is true this can get lucky, but when it is false it explores every way of cutting the string. For `s = "aaa…ab"` (299 `a`s and a `b`) with words `a`, `aa`, …, `a×10`, the number of ways to cut the `a`s is astronomically large, and every single one fails at the `b`.

## Memoization

`canSplit(start)` depends only on `start`, so there are only `n + 1` different questions. Cache each answer (true/false) the first time it is computed. Each position then tries at most one candidate per possible word length, and the exponential blowup disappears.

## Bottom-up table

Fill `dp` from left to right instead, so every `dp[j]` is final before any later `dp[i]` reads it:

1. Put the words in a hash set and record `maxLen`, the length of the longest word.
2. `dp[0] = true`.
3. For `i = 1 … n`: for `j` from `max(0, i - maxLen)` to `i - 1`, if `dp[j]` and `s.substring(j, i)` is in the set, set `dp[i] = true` and stop looking.
4. Return `dp[n]`.

For `"seasonsale"` with `[sea, seas, son, sons, ale]`, the reachable positions are 0, 3 (`sea`), 4 (`seas`), 6 (`sea|son`), 7 (`sea|sons`) and 10 (`sea|sons|ale`). Position 4 is a dead end: nothing in the dictionary starts with `ons`. A greedy "take the longest word" strategy would commit to `seas` and fail, but the table remembers every reachable cut, not just one.

The `maxLen` bound matters: a word can't be longer than `maxLen`, so starts further back can never match and there is no point building those substrings.

There is no O(1) space version: `dp[i]` may need any of the last `maxLen` entries, so you keep at least that window (keeping the whole array is simpler).

## Complexity

- **Time:** O(n · L²), where `L` is the longest word length. Each position tries at most `L` starts, and each substring plus hash lookup costs O(L). Without the `maxLen` bound it's O(n² · n) = O(n³) in the worst case.
- **Space:** O(n) for the table, plus the hash set of words.

## Pitfalls

- **Greedy fails.** Taking the longest (or the first) matching word can lead into a dead end, as `seas` does in `"seasonsale"`. You need every reachable cut.
- **Seed `dp[0] = true`.** Without it nothing is ever reachable.
- **Check `dp[j]` before building the substring.** The `&&` short-circuit skips the substring and hash lookup when `j` is unreachable.
- **Use a set, not a list.** `List.contains` scans all words, which multiplies the running time by the dictionary size.
