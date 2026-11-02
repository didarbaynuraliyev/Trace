## Intuition

Instead of asking "when does day `i` get a warmer day?", ask "which waiting days does today answer?". Keep the days that are still waiting. A new day settles every waiting day that is colder than it. Those waiting days are always ordered: their temperatures never increase from the oldest to the newest, because a warmer newcomer would already have settled the colder days before it. So the colder ones are always on top, and a stack is enough.

## Monotonic stack of indices

Walk through the days once with a stack of indices of days that are still waiting:

1. **Settle colder days.** While the day on top of the stack is colder than today, pop it. Today is its first warmer day, so `answer[top] = day - top`.
2. **Wait.** Push today. It's at least as cold as everything below it on the stack, so the order is preserved.
3. **Leftovers.** Days still on the stack at the end never found a warmer day. Their answer is the default `0`.

In `[41, 35, 38, 33, 36, 46, 40, 52]`, by day 5 the stack holds days 0, 2 and 4 (41°, 38°, 36°). The 46° settles all three at once: answers 5, 3 and 1.

## Complexity

- **Time:** O(n). Each index is pushed once and popped at most once, so the inner `while` runs at most n times in total.
- **Space:** O(n) for the stack when the temperatures never rise.

## Pitfalls

- **Store indices, not temperatures.** The answer is a distance, so you need to know *when* the waiting day was.
- **Strictly warmer.** Pop only on `<`. With `≤`, a day with the same temperature would wrongly settle an earlier one, so `[50, 50, 51]` would give `1` instead of `2` for day 0.
- **No final pass needed.** Java initializes `int[]` to zeros, which is already the answer for days that never warm up.
