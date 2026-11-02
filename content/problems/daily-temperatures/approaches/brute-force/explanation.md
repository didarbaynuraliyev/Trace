## How it works

1. For each `day`, walk forward through the later days one at a time.
2. Stop at the first day that is strictly warmer and set `answer[day]` to the distance.
3. If the walk reaches the end without finding one, `answer[day]` stays `0`.

## Complexity

- **Time:** O(n²). When the temperatures keep dropping, every day scans to the end of the array: about n²/2, or 4.5·10¹⁰ comparisons at `n = 3·10⁵`.
- **Space:** O(1) extra, besides the output array.

## Compared with the best approach

It's the direct reading of the problem, and it's fast when warmer days come soon after. But in a long cold spell every day re-reads the same falling temperatures. The stack turns the question around: each new day settles the waiting days it is warmer than, so every day is pushed once and popped at most once.
