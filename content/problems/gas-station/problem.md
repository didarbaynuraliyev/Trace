There are `n` gas stations on a circular road, numbered `0` to `n - 1`. Station `i` lets you fill up `gas[i]` units of fuel, and driving from station `i` to the next station (`i + 1`, or `0` after the last one) burns `cost[i]` units.

Your car has an unlimited tank and starts **empty** at a station of your choice. You fill up there, drive to the next station, fill up again, and so on. The tank may reach exactly `0` on arrival, but it may never go below `0` on the way.

Return the index of the station where you must start to drive **once around the whole loop** and get back to it. If no station works, return `-1`. The inputs are chosen so that at most one starting station works.

### Constraints

- `n == gas.length == cost.length`
- `1 ≤ n ≤ 2·10⁵`
- `0 ≤ gas[i], cost[i] ≤ 10⁴`
- At most one starting station completes the loop.

### Follow-up

Simulating the drive from every station costs O(n²). Can you find the start in a single pass?
