## Intuition

The three rules all say the same thing: *inside a group, no digit twice*. There are 27 groups (9 rows, 9 columns, 9 boxes), and each filled cell belongs to exactly one group of each kind. Give every group a hash set of the digits seen so far, and each cell becomes three O(1) lookups.

## Brute force: O(n³)

For each filled cell, scan its whole row, its whole column and its whole box looking for the same digit. That is about 3·9 reads per cell, which works for 9 × 9 but repeats the same reads over and over. On an `n × n` board it grows to O(n³).

## One pass with 27 sets: O(n²)

1. Create `rows[9]`, `cols[9]` and `boxes[9]`, each an empty set of characters.
2. Visit every cell `(r, c)` and skip `'.'`.
3. Find the box: `box = (r / 3) * 3 + c / 3`. Integer division picks the band (`r / 3`) and the stack (`c / 3`) of 3 × 3 boxes. For example, cell `(4, 7)` is in band 1 and stack 2, so in box `1·3 + 2 = 5`.
4. If the digit is already in `rows[r]`, `cols[c]` or `boxes[box]`, return `false`.
5. Otherwise add the digit to all three sets.

If the scan finishes, no group ever saw a repeat, so return `true`.

## Complexity

- **Time:** O(n²) for an `n × n` board: every cell is visited once with O(1) work. For 9 × 9 that is a constant 81 steps.
- **Space:** O(n²): the 27 sets together hold at most 3 · 81 entries.

## Pitfalls

- **Box index:** `(r / 3) * 3 + c / 3`, not `r / 3 + c / 3`. The latter sends different boxes to the same number (box `(0, 1)` and box `(1, 0)` both become 1).
- **Don't add the empty marker.** Skip `'.'` before touching the sets, or the second empty cell in a row looks like a repeat.
- **Valid doesn't mean solvable.** Only check the given digits; don't try to solve the puzzle.
- **One shared set also works:** store strings such as `"5 in row 0"`, `"5 in col 3"`, `"5 in box 1"`. It's the same idea with different bookkeeping.
