## How it works

1. Build the same rules as the best approach from neighbouring pairs, returning `""` when a word comes after its own prefix. A repeated rule just sets `before[x][y]` to `true` again, so there are no in-degrees to count.
2. Every letter has a `state`: new (0), `VISITING` or `DONE`. Call `hasCycle(c)` for every letter that appears, in alphabetical order.
3. `hasCycle` marks the letter `VISITING` and follows every rule `c → next`. Reaching a letter that is still `VISITING` means the rules lead back into the current path: a cycle, so return `""`.
4. When everything after `c` is done, mark `c` as `DONE` and append it to `finished`. Every letter lands in `finished` after all the letters that must follow it, so `finished` is the alphabet back to front, and `finished.reverse()` is the answer. When several alphabets fit, it can pick a different one than Kahn's algorithm (for `["abc"]` it returns `"cba"`, Kahn returns `"abc"`), and either is accepted.

## Complexity

- **Time:** O(C) to compare neighbours and collect letters. The search visits at most 26 letters and scans 26 × 26 table entries, a constant.
- **Space:** O(1) beyond the input: the 26 × 26 table, `state`, and a call stack at most 26 letters deep.

## Compared with the best approach

A tie on time and space, and with only 26 letters the recursion depth is no concern. Kahn's algorithm stays the best because it builds the answer front to back and detects a cycle by simply counting the letters it placed, while the DFS needs a third colour to tell a cycle apart from a letter that is reached twice (like `a` from `c` in the first example) and has to reverse its result. Kahn's queue also turns into the smallest valid alphabet if you swap it for a min-heap, which the plain DFS order doesn't give you. The DFS is just as good if you already think recursively.
