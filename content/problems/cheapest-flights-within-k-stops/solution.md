## Intuition

At most `k` stops means at most `k + 1` flights. So the question is: what is the cheapest price to reach each city using **at most r flights**, for r = `k + 1`?

That quantity grows naturally one flight at a time. If you know the cheapest prices with at most r flights, then one more pass over all flights gives the cheapest prices with at most r + 1 flights: either keep the old price, or take an r-flight route and add one flight to it.

## Brute force: try every route

Explore every route from `src` with a DFS, stopping after `k + 1` flights, and keep the cheapest one that ends in `dst`. The number of routes grows exponentially with `k`: on a dense map of 100 cities, routes of up to 99 flights are far too many to list.

## Bellman-Ford with k + 1 rounds

1. `cost[src] = 0`, every other city ∞.
2. Repeat `k + 1` times:
   - Copy `cost` into `next`.
   - For every flight `[from, to, price]`: if `cost[from]` is finite and `cost[from] + price < next[to]`, set `next[to]` to that sum.
   - Replace `cost` with `next`.
3. Return `cost[dst]`, or `-1` if it is still ∞.

The copy is the whole trick. In the first example with `k = 1`, round 1 sets `next[1] = 100` and then meets the flight `1 → 2`. Reading `next[1]` would give city 2 the price 200 after one round, but that route uses two flights. Reading `cost[1]`, which is still ∞, keeps every round honest. In round 2 the same rule makes `2 → 3` read `cost[2] = 500` instead of the fresher 200, which correctly rules out the three-flight route 0 → 1 → 2 → 3.

## Complexity

- **Time:** O(k · (n + E)): `k + 1` rounds, each copying `n` prices and scanning every flight once.
- **Space:** O(n) for the two price arrays.

## Pitfalls

- **Updating in place** lets one round chain several flights, so the stop limit is silently ignored. Always read from the previous round's array.
- **Off by one:** `k` stops allow `k + 1` flights, so run `k + 1` rounds.
- **Overflow:** don't add a price to `Integer.MAX_VALUE`. Skip cities whose cost is still ∞.
- **Plain Dijkstra** finds the cheapest route regardless of stops. It only works if each state also records how many flights were used.
