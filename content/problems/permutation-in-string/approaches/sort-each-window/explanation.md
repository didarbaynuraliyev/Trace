## How it works

Sort `s1` once into `target`. Then for every starting index `i` from `0` to `s2.length() - m`, extract `s2.substring(i, i + m)` into a fresh `char[]` `win`, sort `win`, and return `true` if `Arrays.equals(target, win)`.

## Complexity

- **Time:** O(n · m log m) (more precisely `O(m log m + (n − m + 1) · m log m)`). At `m = 10⁵` and `n = 2·10⁵`, sorting `10⁵` windows of `10⁵` characters costs roughly `1.7·10¹¹` comparisons.
- **Space:** O(m). `target` plus a new `char[m]` copy on every window.

## Compared with the best approach

Two adjacent windows share `m − 1` characters, yet sorting copies and re-sorts all `m` characters from scratch on every step. Maintaining 26 letter counts updates the window in two array writes instead of an `O(m log m)` sort.
