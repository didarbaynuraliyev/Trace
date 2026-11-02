## How it works

Maintain `counts[26]` for the active window `[left, right]`. Whenever the `while` condition checks whether `(right - left + 1) - maxCount(counts) > k`, helper `maxCount` scans all 26 entries to find the exact highest frequency in the current window, shrinking `left` until the window is valid again.

## Complexity

- **Time:** O(26 · n), which simplifies to O(n) for uppercase English letters. `maxCount` runs once per `right` advance and once per `left` shrink—up to `2n` calls × `26` slots ≈ `10⁷` reads at `n = 2·10⁵`.
- **Space:** O(1). A single `int[26]` array.

## Compared with the best approach

Recomputing the exact maximum makes the invariant effortless to prove—every accepted window genuinely needs `≤ k` replacements, so you never have to justify why a stale `maxFreq` is safe. In an interview, stating this version first is a great move; the best approach's monotonic `maxFreq` trick shaves off the 26× factor (and would matter much more over a large Unicode or integer alphabet).
