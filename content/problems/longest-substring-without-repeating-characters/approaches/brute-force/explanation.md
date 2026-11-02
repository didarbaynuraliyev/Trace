## How it works

1. For every start index, begin with an empty set.
2. Extend the end one character at a time. If the character is already in the set, this substring has a repeat, and so does every longer one from the same start, so stop.
3. Otherwise add it to the set and update `best` with the length `end - start + 1`.

## Complexity

- **Time:** O(n · min(n, m)), where `m` is the number of distinct characters. Each start walks one repeat-free run, and a run can't be longer than the answer. The stress test has runs of 10⁴ characters in a string of 3·10⁵, so that's about 3·10⁹ set operations. With a large alphabet it's O(n²).
- **Space:** O(min(n, m)) for the set.

## Compared with the best approach

It's correct and easy to explain, but neighbouring starts walk almost the same characters again: in `"cadbzabcde"`, starts 4 and 5 both check `"abcde"`. The sliding window never re-walks anything. It keeps the window from the previous step and only fixes the left edge when a repeat shows up. With a tiny alphabet, such as only lowercase letters, every start stops within 27 characters and brute force is fast enough. Here any `char` is allowed, and that is what makes it time out.
