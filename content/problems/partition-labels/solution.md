## Intuition

A piece that contains some letter must stretch at least to that letter's **last** occurrence. So for each letter, only one number matters: the index of its last copy.

Grow the first piece from index 0. Every letter you meet may push the required end further to the right. Once your position catches up with that required end, every letter inside the piece has appeared for the last time, and you can cut. Then start the next piece right after.

## Brute force

For every candidate cut position, check whether any letter appears on both sides, for example by comparing the sets of letters left and right of the cut. Taking every valid cut gives the answer, but each check costs O(n), so this is **O(n²)** time. It works for 500 characters, but it hides the simple structure.

## Greedy with last occurrences

1. First pass: `last[c] = i` for every index, so `last[c]` ends up as the last index of letter `c`.
2. Second pass: keep `start` and `end`. At each `i`, set `end = max(end, last[s[i]])`.
3. If `i == end`, the piece `start..end` is closed: add `end - start + 1` to the answer and set `start = i + 1`.

**Why cutting at the first possible spot is safe.** While `i < end`, some letter in the current piece still has a copy at `end` or before it, but after `i`, so any cut before `end` would split that letter. The earliest valid cut is exactly when `i` reaches `end`. Cutting there never hurts: the rest of the string shares no letters with the piece, so it can be split exactly as well as if the cut were made later, and a later cut would only merge pieces. Taking the earliest cut every time therefore gives the most pieces.

For `"abcadbefegihi"`, the `a` at index 0 pushes `end` to 3, the `b` at index 1 pushes it to 5, and the piece closes at 5 with length 6. Then `"efe"`, `"g"` and `"ihi"` follow, giving `[6, 3, 1, 3]`.

## Complexity

- **Time:** O(n), two passes over the string.
- **Space:** O(1) besides the output, because `last` has 26 entries.

## Pitfalls

- **Use the last occurrence, not the first or a count.** Only the last copy decides how far a piece must reach.
- **Take the maximum.** A letter whose last copy is already inside the piece must not pull `end` back. Write `end = max(end, last[c])`, not `end = last[c]`.
- **Record lengths, not end indices.** The answer is `end - start + 1`, and `start` moves to `i + 1` after each cut.
