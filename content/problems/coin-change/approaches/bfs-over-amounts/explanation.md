## How it works

1. Think of every amount from 0 to `amount` as a node, and of paying one coin as an edge from `paid` to `paid + coin`. The fewest coins is the shortest path from 0 to `amount`.
2. Breadth-first search goes round by round: the queue first holds 0, then every amount payable with 1 coin, then with 2, and so on. `used` counts the rounds.
3. `seen` makes sure each amount is queued only once, the first time it is reached, which is with the fewest coins. Return `used` when `paid == amount`, or `-1` if the queue runs dry.
4. `coin <= amount - paid` checks for overshooting without computing `paid + coin`, which could overflow for a coin near 2³¹.

## Complexity

- **Time:** O(amount · k). Each amount is queued at most once and tries all `k` coins.
- **Space:** O(amount) for `seen` and the queue.

## Compared with the best approach

It ties with the table: the same time and memory bounds, and it can even stop early when `amount` needs few coins. The table is kept as Best because it needs one array instead of a queue plus a seen array, and because the same table, filled with counts instead of minimums, also answers Coin Change II (the number of ways to pay), which a breadth-first search can't. BFS is a fine choice if you already think of the problem as a shortest path.
