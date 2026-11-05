## How it works

1. Build `out`: for every city, the list of `{to, price}` flights that leave it.
2. `cheapest(city, flightsLeft)` is the lowest price from `city` to `dst` using at most `flightsLeft` flights. At `dst` it returns 0. With no flights left anywhere else it returns ∞ (`Integer.MAX_VALUE`).
3. Otherwise it tries every flight `city → to` and asks `cheapest(to, flightsLeft - 1)`. A finite answer plus the flight's price is a candidate, and the smallest candidate is returned.
4. The answer is `cheapest(src, k + 1)`, or `-1` if it is ∞.

## Complexity

- **Time:** O(nᵏ⁺¹): one call per route of up to `k + 1` flights, and each city has at most n − 1 flights to choose from. On the 100-city stress map, where every city flies to every later one and k = 98, that is 2⁹⁹ ≈ 6·10²⁹ calls.
- **Space:** O(n + E) for `out`, plus a call stack up to `k + 1` deep.

## Compared with the best approach

It is the definition turned into code, and it is correct, because a route only counts while it has flights left. But the same question, the same city with the same number of flights left, comes up again for every route that leads there, and plain recursion solves it from scratch each time (the red calls in the animation). There are only n·(k + 2) different questions. Bellman-Ford with k + 1 rounds answers each of them once, one round per flight, in about 5·10⁵ steps on the same map. Remembering each `cheapest(city, flightsLeft)` in a table would fix it too. Plain DFS is only fine on tiny maps.
