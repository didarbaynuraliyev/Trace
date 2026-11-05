## How it works

1. `canSplit(start)` asks whether the letters from `start` to the end can be split into words. Reaching the end (`start == s.length()`) means they can.
2. Otherwise try every word in `wordDict`, in order. If `s.startsWith(word, start)` and `canSplit(start + word.length())` is true, return true.
3. If no word works, return false. The answer is `canSplit(0)`.

## Complexity

- **Time:** O(2ⁿ · D · L). With no notes, every way of cutting the string into words gets tried, and each call checks all `D` words at up to `L` letters each. On `"aaa…ab"` (299 `a`s, then a `b`) with the words `a`, `aa`, …, `a×10`, that is about 8.8·10⁸⁹ calls, and every one of them fails at the `b`.
- **Space:** O(n) for the recursion, at most n + 1 calls deep.

## Compared with the best approach

It's the natural first idea, and it can get lucky when the answer is true. But whether the rest from `start` can be split depends only on `start`, so there are only n + 1 different questions. Plain recursion answers them again every time a different sequence of words reaches the same cut point, while the best approach answers each one once.
