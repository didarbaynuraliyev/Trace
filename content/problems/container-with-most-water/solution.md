## Intuition

Start with the widest container, the two outer walls. Say the left wall is the shorter one. Every other container that uses it is narrower and still capped at its height, so none of them can beat what we just measured. That wall has nothing more to offer, and we can throw it away. Repeating this argument removes one wall per step until the pointers meet.

## Brute force: O(n²)

Compute `min(height[i], height[j]) × (j - i)` for every pair `i < j` and keep the maximum. With `n = 2·10⁵` that's 2·10¹⁰ pairs, far too slow.

## Two pointers, dropping the shorter wall: O(n)

1. Put `l` on the first wall and `r` on the last.
2. Measure `area = min(height[l], height[r]) × (r - l)` and update `best`.
3. Move the pointer at the shorter wall one step inward. On a tie, move either one.

In `[2, 7, 4, 1, 6, 3, 5]`: the first container holds `min(2, 5) × 6 = 12`, and the 2 is dropped. Next, `min(7, 5) × 5 = 25` becomes the best, and the 5 is dropped. The remaining containers hold 12, 18, 2 and 4, so the answer is 25.

Why is moving the taller wall pointless? The level would still be capped by the shorter wall, which stays, while the width shrinks. The area can only go down.

## Complexity

- **Time:** O(n). Each step moves one pointer inward, so there are `n - 1` steps.
- **Space:** O(1).

## Pitfalls

- **Width is `r - l`, not `r - l + 1`.** The walls stand at the positions themselves, so neighbours are 1 apart.
- **Move the shorter wall, never the taller one.** Moving the taller one can skip the best container. In `[1, 8, 8, 2]` it would drop the 2 and then an 8, and never measure `min(8, 8) × 1 = 8`.
- **Tallest is not best.** In `[3, 1, 2, 4, 9, 9, 2]` the two 9s hold only 9, while the walls 3 and 9 that are 5 apart hold 15.
