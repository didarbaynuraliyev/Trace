## How it works

1. Build `out`, the flights leaving each city, and set `fewestFlights[c] = ∞` for every city.
2. The heap holds `{price, city, used}` entries, cheapest first. Start with `{0, src, 0}`.
3. Pop the cheapest entry. If `city == dst`, return `price`: nothing left in the heap is cheaper.
4. Skip the entry if it has used all `k + 1` flights, or if `city` was already expanded with `used` flights or fewer. That earlier expansion was no more expensive, so this one can't do better.
5. Otherwise set `fewestFlights[city] = used` and push `{price + p, to, used + 1}` for every flight `city → to` with price `p`.
6. If the heap runs dry, `dst` can't be reached in time: return `-1`.

## Complexity

- **Time:** O(k·E·log(k·E)) in the worst case. A city can be expanded once for each smaller flight count, so up to `k + 1` times, and each expansion pushes all its flights: up to (k + 1)·E ≈ 5·10⁵ heap entries at n = 100, each costing a log factor.
- **Space:** O(n + k·E) for `out`, `fewestFlights` and the heap.

## Compared with the best approach

This is the natural fix for plain Dijkstra, which ignores the stop limit: let each heap entry carry its flight count, and expand a city again whenever it arrives with fewer flights. It's accepted, and it can stop as soon as it pops `dst`, so on many maps it touches only part of the flights. But in the worst case it expands each city once per flight count, pays a log factor for every entry and keeps up to (k + 1)·E entries in memory. Bellman-Ford does the same (k + 1)·E relaxations with no heap and only two arrays of n prices, and in the judge it runs several times faster on the stress tests.
