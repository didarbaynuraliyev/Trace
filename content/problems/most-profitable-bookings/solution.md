## Intuition

Every request is a yes-or-no choice, and the choices interact only through time. Sort the requests by when they end and look at the last one, booking `i`. Either the best plan skips it, and then it is the best plan of the earlier bookings, or it takes it, and then everything else in the plan must be over by the time booking `i` starts. Both cases are smaller versions of the same question, so the answers can be built up from the left.

Greedy rules don't work here. With `[0, 6)` paying 10 and `[0, 2)`, `[2, 4)`, `[4, 6)` paying 3 each, "ends first" collects 9 and misses 10. With `[2, 8)` paying 10 and `[0, 4)`, `[5, 10)` paying 6 each, "pays most" collects 10 and misses 12.

## Sort by end, DP + binary search

1. Put each request into a `{start, end, fee}` triple and sort the triples by `end`. Copy the sorted ends into `ends`.
2. `best[i]` is the most you can earn from the first `i` bookings in that order, and `best[0] = 0`.
3. For booking `i` (the `i`-th in end order), binary search `ends` for `fitting`, the number of bookings with `end ≤ start`. Because the list is sorted by end, those bookings are exactly the first `fitting` ones, and the booking itself is not among them since it ends after it starts.
4. `best[i] = max(best[i - 1], best[fitting] + fee)`.
5. Return `best[n]`.

In the first example the order by end is `[0,3)`, `[1,4)`, `[4,6)`, `[3,7)`, `[5,9)`. For `[3,7)` paying 8, only `[0,3)` is over by time 3, so `fitting = 1` and taking it gives `best[1] + 8 = 4 + 8 = 12`, which beats skipping it (`best[3] = 8`).

## Complexity

- **Time:** O(n log n): the sort, then one binary search per booking.
- **Space:** O(n) for the sorted triples, `ends` and `best`.

## Pitfalls

- **Ends equal starts.** A booking that ends at `t` lets another start at `t`, so the search counts ends that are `≤ start`, not `< start`.
- **Overflow.** Up to `2·10⁵` fees of up to `10⁹` each add up to `2·10¹⁴`. Keep `best` as `long[]`.
- **Sort by end, not start.** The bookings that fit before booking `i` form a prefix only in end order. Sorted by start, a short booking further right can end long before a long booking on the left.
- **Use the binary search result as a count.** `best[fitting]` is the best plan of the first `fitting` bookings, so there is no off-by-one to add.
