## Intuition

The water above bar `i` rises until it would spill over the lower of two walls: the tallest bar on its left and the tallest bar on its right (counting bar `i` itself). So bar `i` holds `min(maxLeft, maxRight) - height[i]`. We only need the *smaller* of the two maxima, and two pointers can tell us which one is smaller without ever computing the other.

## Brute force: O(n²)

For every bar, scan left for the tallest bar and right for the tallest bar, then add `min(maxLeft, maxRight) - height[i]`. With `n = 2·10⁵` that's 4·10¹⁰ steps. Precomputing both maxima in two arrays fixes the time (O(n)) but costs O(n) memory.

## Two pointers with running maxima: O(n)

Keep `l` and `r` at the two ends, with `leftMax` the tallest bar seen from the left and `rightMax` the tallest seen from the right.

- If `height[l] < height[r]`, settle bar `l`. The wall at `r` is at least as tall as everything already passed on the left, so the right side can never be the lower limit for bar `l`. Its level is just `leftMax`: update `leftMax`, add `leftMax - height[l]`, and move `l` right.
- Otherwise settle bar `r` in the mirrored way using `rightMax`, and move `r` left.

In `[5, 2, 1, 4]` the right side is always lower: `rightMax` becomes 4, then the 1 gets 3 units and the 2 gets 2 units, for a total of 5.

Why is the wall at the other pointer always tall enough? A pointer only moves when its own bar is lower than the bar at the other pointer. So the taller of the two current bars is never lower than any bar already settled.

## Complexity

- **Time:** O(n). Each step settles one bar.
- **Space:** O(1). A handful of integers.

## Pitfalls

- **Update the maximum before adding water.** Adding `leftMax - height[l]` with an old `leftMax` smaller than `height[l]` gives a negative amount.
- **Always settle the lower side.** In `[3, 0, 1]`, settling from the left first would give the middle bar 3 units, but the 1 on the right lets everything above level 1 spill out. The correct answer is 1.
- **The ends never hold water.** With fewer than three bars the answer is always 0, and the loop handles that on its own.
