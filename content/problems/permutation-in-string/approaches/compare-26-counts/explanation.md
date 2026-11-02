## How it works

Count the letters of `s1` in `need[26]` and the first `m = s1.length()` letters of `s2` in `window[26]`. Check `Arrays.equals(need, window)`; then for each `right` from `m` to `s2.length() - 1`, add `s2.charAt(right)`, remove `s2.charAt(right - m)`, and call `Arrays.equals(need, window)` again.

## Complexity

- **Time:** O(26 · n + m), which is O(n + m) for lowercase English letters. Each window slide updates two slots and compares up to 26 slots (`~5.2·10⁶` array comparisons at `n = 2·10⁵`).
- **Space:** O(1). Two fixed `int[26]` arrays.

## Compared with the best approach

Calling `Arrays.equals(need, window)` is short, bug-resistant, and more than fast enough for a 26-letter alphabet—making it a strong interview solution. The best approach replaces the 26-slot comparison with a single `missing` integer updated in O(1), which scales cleanly even if the alphabet grows to arbitrary Unicode code points or integers.
