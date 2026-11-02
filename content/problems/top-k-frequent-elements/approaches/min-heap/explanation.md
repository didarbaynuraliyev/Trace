## How it works

1. Count every value with a hash map.
2. Walk the distinct values and push each one into a min-heap ordered by count.
3. Whenever the heap holds more than `k` values, poll the top. It has the smallest count, so at least `k` other values appear at least as often, and it can't be in the answer.
4. At the end the heap holds exactly the `k` most frequent values. Poll them into the result.

## Complexity

- **Time:** O(n log k). Counting is O(n). Each of the d ≤ n distinct values costs one push and at most one poll on a heap of at most k + 1 values, O(log k) each.
- **Space:** O(n + k). O(n) for the map and O(k) for the heap.

## Compared with the best approach

It's accepted, and with a small `k` the log k factor is tiny. But it's still above linear, and every distinct value pays for heap operations. Bucket sort is O(n) because counts are small whole numbers that can serve as indices. A heap is the go-to when `k` is much smaller than `n`, or when the data is a stream: it only ever holds `k + 1` candidates and never needs to know the largest possible count in advance.
