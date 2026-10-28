## Intuition

Picture the sorted numbers cut in the middle. The median depends only on the values right next to the cut: the largest value of the left half and the smallest value of the right half. So store the left half in a **max-heap** (`low`) and the right half in a **min-heap** (`high`). Both values next to the cut are then sitting at the roots.

Two rules keep this picture true:

1. **Order:** every value in `low` is ≤ every value in `high`.
2. **Balance:** `low` has the same number of values as `high`, or one more.

## Brute force: sort on demand

Append to a list and sort it on every `findMedian`: O(n log n) per query, so with 10⁵ queries about 10¹⁰ steps. Keeping the list sorted by inserting with binary search is better but still shifts O(n) elements per `addNum`.

## Two heaps

- `addNum(num)`: push `num` into `low`, then move `low`'s root (its largest value) into `high`. That value was ≥ everything left in `low`, so the order rule holds no matter where `num` belonged. If `high` now has more values than `low`, move `high`'s root (its smallest value) back into `low` to restore the balance.
- `findMedian()`: if `low` is bigger, the count is odd and `low`'s root is the middle value. Otherwise return `(low.peek() + high.peek()) / 2.0`.

For `6, 2, 9`: after `6`, `low = {6}`. After `2`, the 6 is pushed over to `high`, giving `low = {2}`, `high = {6}` and median `(2 + 6) / 2 = 4`. After `9`, the 9 passes through `low` into `high`, `high` becomes too big, and its smallest value 6 returns to `low`: `low = {6, 2}`, `high = {9}`, median `6`.

## Complexity

- **Time:** O(log n) per `addNum` (a constant number of heap operations), O(1) per `findMedian`.
- **Space:** O(n): every number lives in exactly one heap.

## Pitfalls

- **Integer division.** `(a + b) / 2` with two `int`s drops the `.5`. Divide by `2.0`.
- **Don't push straight into the "right" heap by comparing with one root.** That approach works but needs care with empty heaps. Routing every number through `low` and then into `high` is shorter and always keeps the order rule.
- **Overflow.** With values up to `10⁵` the sum of two roots fits in an `int`. For values near `±2³¹`, add them as `long` or `double`.
