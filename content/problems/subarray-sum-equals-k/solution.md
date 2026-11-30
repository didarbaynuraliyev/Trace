## Intuition

Let `prefix[j]` be the sum of the first `j` numbers, with `prefix[0] = 0` for the empty start. Then the block `nums[i..j]` sums to `prefix[j + 1] − prefix[i]`: everything up to `j`, minus everything before `i`.

So a block that ends at `j` sums to `k` exactly when some earlier total equals `prefix[j + 1] − k`. Counting the blocks that end at `j` turns into counting how many earlier totals have one particular value, and a hash map from total to count answers that in O(1).

## Prefix sums with a hash map of counts

Keep `prefix`, the running total, and `prefixCount`, a map from every total seen so far to the number of times it was seen.

1. Seed the map with `0 → 1`. That's the empty prefix before the first number, and it's what lets a block starting at index 0 be counted.
2. For each number, add it to `prefix`.
3. Every earlier total equal to `prefix − k` marks the start of a block that ends here and sums to `k`. Add `prefixCount.getOrDefault(prefix − k, 0)` to `count`.
4. Then record the new total: `prefixCount[prefix] += 1`.

For `nums = [4, 2, 1, −3, 3, −4]` and `k = 3`, the running totals are 4, 6, 7, 4, 7, 3.

- At the `1` the total is 7, and 7 − 3 = 4 was seen once (after the 4), so `[2, 1]` counts.
- At the second `3` the total is 7 again, and 4 has now been seen **twice** (after index 0 and after index 3). Two blocks end here: `[2, 1, −3, 3]` and `[3]`, so `count` grows by 2.
- At the last number the total is 3, and 3 − 3 = 0 is the seed, so the whole array counts.

That makes 4.

## Complexity

- **Time:** O(n). One pass, with one lookup and one update per number, each O(1) on average.
- **Space:** O(n). The map holds up to n + 1 different totals.

## Pitfalls

- **A sliding window doesn't work here.** Shrinking a window once its sum passes `k` assumes the sum only grows as the window widens, which is true only for positive numbers. With `nums = [8, −5, 3]` and `k = 6`, the window drops the 8 as soon as the sum is above 6, so it never sees that `8 − 5 + 3 = 6`. On the first example it finds 2 of the 4 blocks.
- **Seed the map with `0 → 1`.** Without it, blocks that start at index 0 are never counted: `nums = [5], k = 5` would return 0, and the first example would lose the whole array.
- **Look up before you record.** If `prefix` goes into the map first, then for `k = 0` every total finds itself and an empty block is counted: `nums = [1], k = 0` would return 1 instead of 0.
- **Add the count, not 1.** A total can occur several times, and each occurrence is a different start. Adding 1 per match undercounts `[0, 0, 0, 0]` with `k = 0`, which has 10 blocks.
