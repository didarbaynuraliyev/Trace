## How it works

1. Return an empty list for empty `digits`. Otherwise put the empty string in `queue`.
2. For each digit, look up its `letters` and process exactly the `size` prefixes that are in the queue at the start of the round: `poll` each `prefix` from the front and add `prefix + letter` to the back for every letter.
3. After the last digit, the queue holds exactly the complete strings, in keypad order. Copy them into the answer.

A fixed nest of loops would only work for one length; the queue plays the role of "one loop per digit" for any length, level by level instead of depth first.

## Complexity

- **Time:** O(n · 4ⁿ). There are at most `4ⁿ` answers of length `n`, and each `prefix + letter` copies its prefix, so the shorter prefixes add only a constant factor: 340 strings for `"9999"`, 256 of them answers.
- **Space:** O(n · 4ⁿ). Besides the answers themselves, the queue holds a whole level of prefixes at once, up to `4ⁿ⁻¹` strings of length `n − 1` (64 for `"9999"`).

## Compared with the best approach

Both make the same strings in the same order and run equally fast at `n ≤ 4`. The difference is what they keep alive: backtracking edits a single `StringBuilder` of at most `n` letters in place and creates a `String` only for each finished answer, while the queue turns every prefix into its own `String` and stores a full level of them before the last digit. The iterative version is still a good choice when you want to avoid recursion or produce the answers level by level, for example to stop after a fixed number of digits.
