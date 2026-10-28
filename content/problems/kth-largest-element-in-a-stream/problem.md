Numbers arrive one at a time. After each arrival you must report the `k`-th largest number seen so far. Duplicates count separately: among `[5, 5, 3]` the largest is `5` and the 2nd largest is also `5`.

Implement the `KthLargest` class:

- `KthLargest(int k, int[] nums)` remembers `k` and treats every value in `nums` as already seen.
- `int add(int val)` records `val` and returns the `k`-th largest of all values seen so far, `val` included.

Whenever `add` is called, at least `k` values have been seen once `val` is counted.

### Constraints

- `1 ≤ k ≤ 10⁵`
- `k - 1 ≤ nums.length ≤ 10⁵`
- `-10⁴ ≤ nums[i], val ≤ 10⁴`
- At most `10⁵` calls to `add`.

### Follow-up

Sorting everything after each call costs O(n log n) per `add`. Can every `add` run in O(log k)?
