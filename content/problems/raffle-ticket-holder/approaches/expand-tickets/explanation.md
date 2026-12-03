## How it works

1. Add up the counts into `total`, then allocate `owner = new int[total]`, one cell per ticket.
2. For each `person`, fill the next `tickets[person]` cells with `person`.
3. `holder(ticket)` reads `owner[ticket − 1]`.

## Complexity

- **Time:** O(total) setup and O(1) per call.
- **Space:** O(total). One person with 10⁹ tickets already needs a 4 GB array, and a Java array can't hold more than 2³¹ − 1 cells at all, while the total here can reach 2·10¹⁴.

## Compared with the best approach

It answers each call with a single array read, but its memory grows with the number of tickets instead of the number of people. The prefix-sum array keeps one `long` per person and pays only about 18 comparisons per call. Expanding is reasonable when the total is small and fixed, for example a few hundred weighted options looked up millions of times.
