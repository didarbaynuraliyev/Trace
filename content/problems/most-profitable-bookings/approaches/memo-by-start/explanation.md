## How it works

1. Sort the bookings by `start` and copy the starts into `starts`.
2. `best(i)` is the most you can earn from bookings `i` to the end of that order, and `best(n) = 0`.
3. `best(i) = max(best(i + 1), fee + best(next))`: skip booking `i`, or take it and continue at `next`, the first booking that starts at or after its end. `firstStartingFrom` finds `next` by binary search.
4. `memo` starts filled with `-1` for "not solved yet". Each `best(i)` is stored the first time it is worked out, and every later call reads it.

## Complexity

- **Time:** O(n log n): the sort, then each `best(i)` is solved once with one binary search.
- **Space:** O(n) for the memo, plus up to n + 1 nested calls, because `best(0)` asks `best(1)`, which asks `best(2)`, and so on before anything is stored.

## Compared with the best approach

Same speed, and the recursion reads almost like the problem statement, so it's a fine way to find the idea in an interview. The cost is the call stack: about 2·10⁵ calls deep at the limit, which only works because the judge gives code a large stack, and the memo needs a sentinel value. The bottom-up loop over bookings sorted by end fills the same kind of table with no recursion.
