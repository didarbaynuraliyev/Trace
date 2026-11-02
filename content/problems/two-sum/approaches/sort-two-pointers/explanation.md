## How it works

1. Sort the **indices** by their values, so you still know where each value came from.
2. Put `lo` on the smallest value and `hi` on the largest.
3. If the sum is too small, the smallest value can't pair with anything that's left, so move `lo` right. If it's too big, move `hi` left. Stop when the sum hits `target`.

Each step rules out one value for good, so the scan after sorting is linear.

## Complexity

- **Time:** O(n log n) for the sort, plus O(n) for the scan.
- **Space:** O(n) for the index array.

## Compared with the best approach

It's fast enough to be accepted, and it's the right tool for **Two Sum II**, where the input is already sorted and the scan alone is O(n) with O(1) space. Here, though, the sort costs an extra log n factor, and you have to carry the original indices through it. The hash map skips both.
