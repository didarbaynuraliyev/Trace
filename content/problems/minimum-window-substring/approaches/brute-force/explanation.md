## How it works

Count the characters of `t` in `target[128]` and record `need`, the number of distinct characters required. Then for every starting index `i`, clear a fresh `window[128]` and extend `j` rightward until `have == need` (at which point extending `j` further can only lengthen the substring, so `break`) or `j` hits the end of `s`.

## Complexity

- **Time:** O(n² + m). Starts whose suffix never covers `t` (or covers it only near the end) scan up to `n − i` characters each—about `4.5·10¹⁰` reads at `n = 3·10⁵`.
- **Space:** O(1). Two fixed `int[128]` ASCII tables.

## Compared with the best approach

Even with the `break` optimization, advancing `i` to `i + 1` throws away `window` and re-reads the entire substring `s[i + 1 .. j]`. A two-pointer sliding window keeps `window` intact when `left` advances by one character, so `right` never moves backward and every index is visited at most twice.
