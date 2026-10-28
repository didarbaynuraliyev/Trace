## Intuition

Without stars, one counter solves the problem: add 1 for `'('`, subtract 1 for `')'`, fail if it goes negative, and succeed if it ends at 0.

With stars, each choice of stars gives its own counter. Instead of following every choice, track the **set** of values the counter could have right now. That set turns out to always be a contiguous range `[lo, hi]`, so two numbers describe all `3ᵏ` choices at once.

## Brute force

Recurse over the string with the current counter. A `'*'` branches three ways: `+1`, `0` and `-1`. Prune when the counter goes negative and accept when the end is reached at 0. In the worst case this is **O(3ᵏ)** for `k` stars: a string of 98 stars followed by `"(("` explores an astronomical number of branches before giving up. Memoising on `(index, counter)` brings it down to O(n²), but the range idea is simpler and faster.

## Greedy: the range of open counts

Keep `lo` and `hi`, the smallest and largest possible number of unclosed `'('`.

1. `'('`: `lo++`, `hi++`. Every scenario opens one more bracket.
2. `')'`: `lo--`, `hi--`. Every scenario closes one.
3. `'*'`: `lo--`, `hi++`. A scenario with count `v` can become `v - 1`, `v` or `v + 1`.
4. If `hi < 0`, return `false`: even the most generous scenario has a `')'` with nothing to close.
5. Set `lo = max(lo, 0)`: a scenario whose count dropped below 0 is dead, and removing it leaves the others untouched.

At the end, return `lo == 0`.

**Why two numbers are enough.** Assume the possible counts are exactly the whole range `[lo, hi]`. A bracket shifts every count by the same amount, so the result is again a whole range. A star sends each `v` to `{v - 1, v, v + 1}`. Because the "nothing" option keeps `v` itself, the neighbouring sets overlap, and their union is the whole range `[lo - 1, hi + 1]` with no gaps. Removing negative counts cuts the range at 0 and keeps it whole. So `[lo, hi]` stays exact at every step, and the string can be balanced exactly when 0 is in the final range, which after clamping means `lo == 0`.

For `"((*)*))"` the range goes `[1, 1]`, `[2, 2]`, `[1, 3]`, `[0, 2]`, `[0, 3]`, `[0, 2]`, `[0, 1]`. It ends containing 0, so the answer is `true`.

## Complexity

- **Time:** O(n), one pass.
- **Space:** O(1), two integers.

## Pitfalls

- **Check `hi < 0` before clamping `lo`.** Clamping first would hide the moment when no scenario survives.
- **Clamp `lo` at 0 after every character.** Without it, `"*("` ends with `lo = 0` and returns `true`: the scenario that reads the star as `')'` dips to −1 and is then "repaired" by the `'('`, although a `')'` with nothing to close can never be undone.
- **The end test is `lo == 0`, not `hi == 0`.** `hi` may stay positive because some scenarios leave brackets open; you only need one scenario to finish at 0.
- **Scanning in only one direction is enough here.** The two-pointer variant that also scans right to left is correct too, but the clamped range already captures both constraints.
