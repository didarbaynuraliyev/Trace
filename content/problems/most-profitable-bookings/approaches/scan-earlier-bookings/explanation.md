## How it works

1. Sort the bookings by `end`.
2. `bestEndingWith[i]` is the best total of a plan whose **last** booking is booking `i`.
3. For booking `i`, check every booking `j` to its left. If `j` ends by the time `i` starts, the plan ending with `j` can be extended, so `before` keeps the largest such `bestEndingWith[j]`.
4. `bestEndingWith[i] = before + fee`, and the answer is the largest value in the table.

## Complexity

- **Time:** O(n²). Booking `i` checks all `i` bookings before it, n·(n − 1)/2 checks in total: about 2·10¹⁰ at n = 2·10⁵.
- **Space:** O(n) for the sorted bookings and the table.

## Compared with the best approach

It's a correct and natural first DP, the same shape as the classic "longest chain" table. The waste is in the inner loop: in end order, the bookings that fit before booking `i` are always a prefix of the list, so one binary search finds where the prefix stops. Keeping `best[i]` as the best plan of the whole prefix (not only plans that end exactly at `i`) then gives the answer for that prefix in one lookup instead of a scan.
