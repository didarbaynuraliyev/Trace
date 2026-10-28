## Intuition

To make a substring a single repeated letter as cheaply as possible, keep its most common letter and overwrite everything else. So a substring of length `len` whose most common letter appears `maxFreq` times needs exactly `len - maxFreq` changes, and it's fixable when `len - maxFreq ≤ k`.

That test only needs letter counts, which a sliding window can maintain as it moves.

## Brute force: O(n²)

For every start, extend the end one letter at a time, updating 26 counts and the largest count, and stop once the substring needs more than `k` changes. That is O(n²) steps in the worst case, about 2·10¹⁰ for `n = 2·10⁵`.

## Sliding window with letter counts

Move `right` across the string and keep the window `[left, right]` fixable:

1. Add `s[right]`: increment its count and set `maxFreq = max(maxFreq, count)`.
2. While `(right - left + 1) - maxFreq > k`, the window needs too many changes. Remove `s[left]` from the counts and move `left` forward.
3. Record `best = max(best, right - left + 1)`.

In `"BAAACAB"` with `k = 1`, the window `"BAAAC"` needs 2 changes, so the `B` on the left is dropped. Adding the next `A` gives `"AAACA"`, which needs only 1 change: length 5.

**Why `maxFreq` never decreases.** After removing letters, the true largest count in the window can be smaller than `maxFreq`. We don't recompute it. A stale `maxFreq` can let a window pass the check while it really needs more than `k` changes, but such a window is never longer than `best`. The window only grows past `best` after a letter's count exceeds the old `maxFreq`, and at that moment `maxFreq` is accurate again. So the answer stays correct, and the loop body runs at most once per step.

## Complexity

- **Time:** O(n). `left` and `right` each move at most `n` times.
- **Space:** O(1). 26 counters.

## Pitfalls

- **Keep the most common letter, not the first one.** The cost of a window is `len - maxFreq`, whichever letter that is.
- **`k = 0` is valid.** The answer is then just the longest run of one letter.
- **Recomputing the real maximum after each removal is correct,** but it costs 26 steps per move. The stale `maxFreq` trick avoids that without changing the answer.
