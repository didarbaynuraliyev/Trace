## How it works

Store character counts for `t` and the active window `[left, right]` in two `int[128]` arrays. On each `right` advance, increment `window[s.charAt(right)]`, then while `covers(window, target)` returns `true` (by checking `window[c] >= target[c]` across `'A'..'z'`), update the shortest window and shrink from `left`.

## Complexity

- **Time:** O(|Σ| · n + m), where `|Σ| = 58` ASCII slots from `'A'` to `'z'`—up to `2n · 58 ≈ 3.5·10⁷` array comparisons at `n = 3·10⁵`.
- **Space:** O(|Σ|) (`O(1)` for fixed ASCII). Two 128-element `int` arrays.

## Compared with the best approach

Writing a four-line `covers` helper avoids the subtle `Integer.equals` / threshold-crossing bug in `have == need`, so it is a reliable fallback if you get stuck in an interview. Its cost is re-checking up to 58 slots on every pointer move—and if the input alphabet were full Unicode instead of ASCII letters, scanning the whole alphabet each step would become prohibitive, whereas `have == need` stays strictly O(n + m) with O(k) space.
