## How it works

1. The constructor copies `nums` into a list and sorts it once.
2. `add(val)` binary-searches for the first value that is `≥ val`. That index is where `val` belongs.
3. Insert `val` there. Every value after it shifts one slot to the right, so the list stays sorted.
4. Return the value at index `size − k`: the smallest of the last `k`.

## Complexity

- **Time:** O(n) per `add`. Finding the spot takes O(log n), about 17 steps for 1.5·10⁵ values, but the insert shifts every larger value, about 5·10⁹ moves over the stress test.
- **Space:** O(n): every value ever seen stays in the list.

## Compared with the best approach

It's accepted here, because the shift is one fast block copy in memory: about 0.4 s on the stress test, against about 0.02 s for the heap. Still, each call can move the whole list, and the list grows with every value ever seen, even though only the top `k` can matter. The best approach keeps just those `k` in a min-heap, so each `add` is O(log k) with O(k) memory. A sorted list is a fine choice when you also need other ranks, like the median or any `k` chosen later.
