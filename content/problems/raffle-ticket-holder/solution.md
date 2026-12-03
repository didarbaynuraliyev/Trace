## Intuition

The ticket numbers split into one block per person, back to back. Person `i`'s block ends at the running total `tickets[0] + … + tickets[i]` and starts right after the previous person's block ends.

So the question "who holds ticket `t`?" becomes "which block contains `t`?", and that's the first person whose block ends at `t` or later. The block ends only grow from person to person, so they form a sorted array, and finding the first value that reaches `t` in a sorted array is a binary search.

## Prefix sums + binary search

1. In the constructor, walk the people once and store `lastTicket[i]`, the running total after person `i`. Keep the total in a `long`.
2. In `holder(ticket)`, search the range `lo = 0`, `hi = n − 1`:
   - if `lastTicket[mid] < ticket`, person `mid`'s block ends before the ticket, and so do all earlier blocks: `lo = mid + 1`;
   - otherwise person `mid`'s block reaches the ticket, so the holder is `mid` or someone earlier: `hi = mid`.
3. When `lo == hi`, return `lo`.

With `tickets = [2, 5, 1, 6, 3]`, `lastTicket = [2, 7, 8, 14, 17]`. For ticket 9: `mid = 2` ends at 8 < 9, so `lo = 3`; `mid = 3` ends at 14 ≥ 9, so `hi = 3`. Person 3 holds tickets 9 to 14.

## From a lookup to a random draw

A real raffle draws a random winner, with each person's chance proportional to the tickets they bought. A judge can't check a random answer, so `holder` takes the drawn number as input. Turning it into a weighted random pick is one line:

```java
long drawn = ThreadLocalRandom.current().nextLong(1, total + 1);
int winner = raffle.holder(drawn);
```

Every number from 1 to `total` is equally likely, and person `i` owns exactly `tickets[i]` of them, so they win with probability `tickets[i] / total`. The same structure serves weighted load balancing, sampling by frequency, or picking an ad by bid: weights become block sizes, and a uniform draw over the total picks a block.

If the weights never change and the draws are very frequent, the alias method answers each draw in O(1) after O(n) setup. It's more code, and prefix sums are usually what an interviewer expects.

## Complexity

- **Time:** O(n) for the constructor, O(log n) per `holder` call, about 18 steps at n = 2·10⁵.
- **Space:** O(n) for `lastTicket`, one `long` per person no matter how many tickets they bought.

## Pitfalls

- **Totals overflow an `int`.** Three people with 10⁹ tickets each already make 3·10⁹ > 2³¹ − 1. Both the running total and the `ticket` parameter must be `long`.
- **Search for the first block end ≥ ticket, not an exact match.** Most tickets fall strictly inside a block, so `Arrays.binarySearch` looking for `ticket` itself usually misses. If you use it, convert its negative insertion point back into an index.
- **Block ends belong to their block.** Ticket 7 in `[2, 5, 1, 6, 3]` is person 1's last ticket, not person 2's first. Compare with `<` when moving `lo`, so that `lastTicket[mid] == ticket` keeps `mid` in range.
- **Numbers start at 1.** Person 0's block is `1` to `tickets[0]`, not `0` to `tickets[0] − 1`. Shifting by one in either direction gives the wrong person at every block border.
