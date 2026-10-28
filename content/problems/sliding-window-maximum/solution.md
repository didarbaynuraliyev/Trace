## Intuition

When a new value `x` enters the window, every older value `y ≤ x` becomes useless: `x` is at least as large and leaves the window later, so `y` can never be the maximum again. Throw such values away immediately. What's left, read from oldest to newest, is a strictly **decreasing** sequence. Its oldest element is the maximum of the window.

## Brute force: O(n · k)

For each of the `n - k + 1` windows, scan its `k` values for the maximum. With `n = 3·10⁵` and `k = 1.5·10⁵` that's over 10¹⁰ comparisons. A max-heap with lazy deletion gets this down to O(n log n), but there's a linear solution.

## Monotonic deque

Store indices (not values) in a deque, so you can tell when the front has left the window:

1. **Pop smaller values from the back.** While `nums[back] ≤ nums[right]`, pop the back. Then push `right`.
2. **Expire the front.** If the front index is `≤ right - k`, it's outside the window, so pop it from the front. At most one index expires per step, because the window moves by one.
3. **Read the answer.** Once `right ≥ k - 1`, the window is full and its maximum is `nums[front]`.

In `[9, 4, 7, 2, 1, 5, 3]` with `k = 3`, the 7 pops the 4, so the deque holds the values 9 and 7. When the 9 slides out, the 7 is at the front. Later the 5 pops the 1 and the 2. Then the 7 expires, which leaves the 5 as the maximum.

## Complexity

- **Time:** O(n). Each index is pushed once and popped at most once.
- **Space:** O(k) for the deque, plus the output array.

## Pitfalls

- **Store indices, not values.** With values alone you can't tell whether the front has left the window, especially when values repeat.
- **Pop with `≤`, not `<`.** Both work, but `≤` drops older duplicates and keeps the deque shorter. Either way the front still holds the right value.
- **The first answer appears at `right = k - 1`.** Its slot in the result is `right - k + 1`.
