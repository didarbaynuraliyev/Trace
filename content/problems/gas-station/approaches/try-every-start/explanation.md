## How it works

1. Try every station `start` from `0` to `n - 1`, each time with an empty `tank`.
2. Drive leg by leg: the station after `legs` legs is `i = (start + legs) % n`. Add `gas[i] - cost[i]` to `tank`; if it drops below 0, this start fails, so break out.
3. If `legs` reaches `n`, the car made it all the way around: return `start`. If every start fails, return `-1`.

## Complexity

- **Time:** O(n²). Each attempt can drive up to `n` legs before it fails. On a road where every attempt gets almost all the way around, that is about 2·10¹⁰ legs at `n = 2·10⁵`.
- **Space:** O(1), just `tank` and the counters.

## Compared with the best approach

It is the problem statement turned into code, and it is easy to trust. But an attempt that runs dry leaving station `b` throws away what it learned: the next attempt starts one station later and drives the same stretch again. The one-pass scan uses that failure. Every station between the failed start and `b` was reached with a tank of at least 0, so starting there with an empty tank fails too, and the scan jumps straight to `b + 1`. Each station is read once. Simulating from one start is still the right tool for checking a single candidate.
