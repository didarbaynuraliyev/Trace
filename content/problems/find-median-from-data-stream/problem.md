The **median** of a list of numbers is its middle value once sorted. When the count is even there are two middle values and the median is their average. For `[2, 7, 4]` it is `4`; for `[2, 7, 4, 1]` it is `(2 + 4) / 2 = 3.0`.

Numbers arrive one at a time. Implement the `MedianFinder` class, which can report the median of everything received so far at any moment:

- `MedianFinder()` starts with no numbers.
- `void addNum(int num)` records `num`.
- `double findMedian()` returns the median of all numbers recorded so far. Answers within `10⁻⁵` of the exact value are accepted.

`findMedian` is only called after at least one `addNum`.

### Constraints

- `-10⁵ ≤ num ≤ 10⁵`
- At most `2·10⁵` calls in total.

### Follow-up

Sorting on every `findMedian` costs O(n log n) per call. Can `addNum` run in O(log n) and `findMedian` in O(1)?
