## How it works

1. Same recursion: `count(i, left) = count(i + 1, left) + count(i, left − coins[i])`, where the second term only applies when `coins[i] ≤ left`. `left == 0` gives 1, and running out of coins gives 0.
2. `memo` has one slot for every `(i, left)` pair, all set to −1 first. A pair reached from `count(0, amount)` counts real combinations and never exceeds the final answer, so it is never negative and −1 safely means "not solved yet".
3. Before solving a pair, check its slot and return the stored count if there is one. Otherwise solve it, store it, and return it.

## Complexity

- **Time:** O(n·amount). Each pair is solved once with O(1) work, and every repeat is a lookup: about 1.1·10⁶ calls on the first stress test.
- **Space:** O(n·amount) for the memo, about 1.5·10⁶ ints at the limits, plus the call stack. With a coin of 1, `count(0, 5000)` pays one coin per call and nests 5001 calls deep.

## Compared with the best approach

It's accepted, and it's the natural fix once you see the same pairs coming back. But it keeps the whole table in the memo and makes a function call per pair on a deep stack. The best approach fills the same counts bottom-up, and because each one only needs the previous coin's count at the same amount and the current coin's count further left, one row of amount + 1 numbers is enough. The memo is a fine first step in an interview, before turning the recursion into a loop.
