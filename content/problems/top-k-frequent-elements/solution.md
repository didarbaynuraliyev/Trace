## Intuition

First count how often each value appears. Then the task is "pick the `k` values with the largest counts". A general sort is overkill here: every count is an integer between `1` and `n`. Values with a small, known range can be placed directly by their value (bucket sort), so we use the **count itself as an index**.

## Brute force: O(n log n)

Count with a hash map, then sort the distinct values by count in descending order and take the first `k`. A min-heap of size `k` improves this to O(n log k). Both are fine in practice, but neither is linear.

## Bucket sort by frequency: O(n)

1. Build `count`: value → number of occurrences.
2. Create `buckets[0..n]`, where `buckets[f]` will hold every value that appears exactly `f` times. No value can appear more than `n` times, so `n + 1` buckets are enough.
3. For each distinct value `x`, add it to `buckets[count[x]]`.
4. Walk `f` from `n` down to `1` and copy values out of `buckets[f]` until `k` have been collected.

For `[5, 3, 5, 8, 3, 5, 9]` and `k = 2`: bucket 3 holds `5`, bucket 2 holds `3`, and bucket 1 holds `8, 9`. Reading from the top gives `5`, then `3`, and we stop.

## Complexity

- **Time:** O(n). Counting is O(n), there are n + 1 buckets, and each distinct value is placed and read once.
- **Space:** O(n) for the map and the buckets.

## Pitfalls

- **Size the buckets `n + 1`, not `n`.** If all elements are equal, the count is `n` and needs index `n`.
- **Fill the buckets from the map, not from `nums`.** Iterating `nums` would put the same value into a bucket once per occurrence.
- **Stop once you have `k` values.** Walking the remaining buckets wastes time, and without the `filled < k` guard a large bucket could overflow the result array.
