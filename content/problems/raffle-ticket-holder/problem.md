A raffle sells numbered tickets. Person `i` buys `tickets[i]` tickets, and the numbers are handed out in order, person by person: person `0` gets numbers `1` to `tickets[0]`, person `1` gets the next `tickets[1]` numbers, and so on until everyone has their block.

Implement the `Raffle` class:

- `Raffle(int[] tickets)` records how many tickets each person bought.
- `int holder(long ticket)` returns the index of the person who holds ticket number `ticket`.

Every `ticket` passed to `holder` is between `1` and the total number of tickets sold. The total can be far larger than an `int` can hold.

### Constraints

- `1 ≤ tickets.length ≤ 2·10⁵`
- `1 ≤ tickets[i] ≤ 10⁹`, so the total can reach `2·10¹⁴`
- `1 ≤ ticket ≤ total`
- At most `2·10⁵` calls to `holder`.

### Follow-up

In a real draw the winning number is random, so someone who bought twice as many tickets is twice as likely to win. A random answer can't be judged, which is why `holder` receives the drawn number instead of drawing it. To run the draw yourself, pick a uniform random number from `1` to `total`, for example with `ThreadLocalRandom.current().nextLong(1, total + 1)`, and pass it to `holder`. Person `i` then wins with probability `tickets[i] / total`.

Checking every person on every call takes O(n). Can `holder` run in O(log n) after O(n) setup?
