## How it works

1. The constructor stores every value of `nums` in one list.
2. `add(val)` appends `val` and sorts the whole list in ascending order.
3. The `k` largest values are now the last `k`, so return the one at index `size − k`.

## Complexity

- **Time:** O(n log n) per `add`, where `n` is the number of values seen so far. Java's sort notices that only the last value is out of place, but it still walks all `n` values on every call: about 10¹⁰ comparisons for 10⁵ adds on top of 5·10⁴ starting values.
- **Space:** O(n): every value ever seen stays in the list.

## Compared with the best approach

It's the most direct translation of the question, and it's fine when there are only a handful of calls. But each call redoes the ordering of everything, although only one value is new, and it keeps values that can never be the answer again. The best approach keeps just the `k` largest values in a min-heap, so each `add` costs O(log k) and the memory stays at `k`.
