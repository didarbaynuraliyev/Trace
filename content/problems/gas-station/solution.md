## Intuition

Only the difference `gain[i] = gas[i] - cost[i]` matters: it is how much the tank changes on the leg that leaves station `i`. A start works if the running sum of gains, beginning there and wrapping around, never drops below zero.

Two observations make one pass enough:

1. If the gains of all stations add up to a negative number, no start can work: the loop needs more fuel than exists.
2. If a drive that starts at `a` runs dry while leaving station `b`, then **no station between `a` and `b` can be the start either**, so the next candidate is `b + 1`.

## Brute force

Try every station as the start and simulate the loop until the tank goes negative or the car returns. Each simulation is O(n), so the total is **O(n²)** time and O(1) space. On a road where every attempt gets almost all the way around before failing, that is around 2·10¹⁰ steps for `n = 2·10⁵`.

## One pass with restarts

Keep `total`, `tank` and `start = 0`. For each station `i`:

1. Add `gain[i]` to both `total` and `tank`.
2. If `tank < 0`, the attempt from `start` failed: set `start = i + 1` and `tank = 0`.

At the end, return `-1` if `total < 0`, otherwise `start`.

**Why skipping the whole stretch is safe.** Take any station `k` strictly between `a` and `b`. The drive from `a` arrived at `k` with a tank of at least 0, because it hadn't failed yet. Starting at `k` instead means arriving there with exactly 0, so from `k` on you have at most as much fuel as the attempt from `a` had, and that attempt failed at `b`. So `k` fails at `b` or earlier. In the first example, the attempt from station 1 reaches station 2 holding 2 units and then dies; starting at station 2 with nothing is hopeless.

**Why the final `start` works when `total ≥ 0`.** Draw the running sum of gains around the loop. Every restart happens at a new lowest point of that sum, because the stretch just abandoned had a negative total. So `start` sits just after the lowest point of the whole curve. From there the sum can't fall below where it began before the end of the array (the scan never failed again), and after wrapping around it is offset by `total ≥ 0`, so it stays above the lowest point everywhere. The tank never goes negative.

## Complexity

- **Time:** O(n), one pass.
- **Space:** O(1).

## Pitfalls

- **Don't move `start` by one.** Setting `start = start + 1` after a failure is correct but leads back to O(n²). Jump straight to `i + 1`.
- **Check `total`, not the final `tank`.** The final `tank` only covers the stations from `start` to the end, so it can be non-negative even when the loop is impossible.
- **Reset `tank` to 0, not to `gain[i]`.** The new attempt starts at `i + 1` with an empty tank; station `i` belongs to the failed attempt.
