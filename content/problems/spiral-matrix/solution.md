## Intuition

After you walk once around the outside of the grid, the cells you haven't visited form a smaller rectangle, and reading *its* spiral is the same problem again. So all you need to track is the current rectangle: its `top` and `bottom` rows and its `left` and `right` columns. Every finished edge moves one of those four walls inward by one.

## Brute force: simulate with a visited grid

Walk in a direction (right, down, left, up) and turn clockwise whenever the next cell is outside the grid or already visited. It is O(m·n) time, but it needs an extra `m × n` boolean grid and the turning logic is easy to get wrong.

## Four shrinking boundaries

For

```
5  1  8  2
6  0  3  7
4  9 -2 10
```

start with `top = 0`, `bottom = 2`, `left = 0`, `right = 3`.

1. Top row, left to right: `5 1 8 2`. Row 0 is used up, so `top = 1`.
2. Right column, top to bottom: `7 10`. `right = 2`.
3. Bottom row, right to left: `-2 9 4`. `bottom = 1`.
4. Left column, bottom to top: `6`. `left = 1`.

The rectangle is now row 1, columns 1–2. The next lap reads its top row `0 3`, after which `top = 2 > bottom = 1` and the loop ends.

Steps 3 and 4 need a guard. When only one row is left, step 1 has already read it, and walking "the bottom row" would read it again backwards. The same goes for a single leftover column in step 4. So walk the bottom row only if `top ≤ bottom`, and the left column only if `left ≤ right`.

## Complexity

- **Time:** O(m·n): each cell is added exactly once.
- **Space:** O(1) besides the output list: four integers.

## Pitfalls

- **Forgetting the guards** duplicates the middle row of a grid like `3 × 5`, or the middle column of a `5 × 3` grid.
- **Corners belong to one edge only.** Move `top` before walking the right column and `right` before walking the bottom row, so each corner is read once.
- **Single row or column:** `1 × n` and `m × 1` grids must work: one top-edge or right-edge walk and the loop ends.
- **`while` condition:** both `top ≤ bottom` and `left ≤ right` must hold. If either pair has crossed, nothing is left.
