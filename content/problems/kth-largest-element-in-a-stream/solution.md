## Intuition

The `k`-th largest value is the *smallest* member of the club "the `k` largest values so far". A newcomer either joins the club, pushing out its weakest member, or is too small to get in at all. Values that are kicked out or never get in can never matter again, because the club only gets stronger. So we only need to store the club itself, and quickly find its weakest member: that is a min-heap of size `k`.

## Brute force: O(n log n) per add

Keep every value in a list and sort it after each `add`, then read index `size - k`. With 5·10⁴ starting values and 10⁵ calls that is about 10⁵ sorts of 10⁵ values, far too slow. Inserting into an already sorted list with binary search still shifts O(n) elements per call.

## Min-heap of size k

- The heap holds at most `k` values. Its root is the smallest of them.
- `add(val)`: push `val`. If the heap now holds `k + 1` values, pop the root: it has `k` values at least as large above it, so it can never be the `k`-th largest again.
- Return the root.
- The constructor calls `add` for each value in `nums`, which also trims a long `nums` down to `k` values.

For `k = 3` and `nums = [4, 1, 7]` the heap is `{1, 4, 7}`. `add(3)` gives `{1, 3, 4, 7}`, the root `1` is dropped, and the new root `3` is returned. `add(9)` drops `3` and returns `4`.

## Complexity

- **Time:** O(log k) per `add`, O(n log k) for the constructor.
- **Space:** O(k): the heap never holds more than `k + 1` values.

## Pitfalls

- **Min-heap, not max-heap.** A max-heap's root is the largest value, which is the wrong end: you need fast access to the weakest of the top `k`.
- **Duplicates count.** Never skip a value because an equal one is already in the heap; `[5, 5, 3]` has `5` as its 2nd largest.
- **`nums` can be shorter than `k`.** It may hold `k - 1` values, so the first `add` must not assume the heap is already full.
