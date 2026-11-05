## How it works

1. Store every incoming number in an `ArrayList<Integer> values`: `addNum(num)` simply appends in O(1).
2. On every `findMedian()`, call `Collections.sort(values)` and return either `values.get(n / 2)` when `n` is odd or `(values.get(n / 2 - 1) + values.get(n / 2)) / 2.0` when `n` is even.

## Complexity

- **Time:** O(1) per `addNum`, O(n log n) per `findMedian`. Over `10⁵` alternating `addNum` and `findMedian` calls (`2·10⁵` total calls), sorting costs ~`8·10¹⁰` operations and exceeds the time limit.
- **Space:** O(n) for `values` and TimSort's scratch array.

## Compared with the best approach

If `findMedian` were called only once at the very end of a batch load, lazy sorting would beat maintaining two heaps on every insert. When queries interleave with updates—as in a live stream—re-sorting from scratch on every read turns the workload quadratic, whereas two balanced heaps keep the middle boundary ready at their roots in O(log n) per insert and O(1) per query.
