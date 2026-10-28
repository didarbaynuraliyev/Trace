## Intuition

The letter that runs most often, say `maxCount` times, is the bottleneck. Its runs must be at least `n + 1` units apart, so lay the schedule out in **rounds** of `n + 1` slots, with that letter opening every round. It needs `maxCount` rounds, but the last round only has to hold the letters that also run `maxCount` times. Everything else fits into the holes, one run per round, so a letter's copies always land at least a full round apart.

That gives a lower bound that is also achievable:

`frameLength = (maxCount - 1) · (n + 1) + tiedForMax`

If there are more tasks than holes, the rounds simply grow longer. Longer rounds only widen the gaps, so no cooldown breaks and no idling is needed. The answer is then `tasks.length`. In general the answer is `max(frameLength, tasks.length)`.

## Brute force: simulate with a heap

Simulate time step by step. Keep a max-heap of remaining counts and a queue of letters that are cooling down, each with the time it becomes available again. At each step, move ready letters from the queue back into the heap, then run the letter with the most remaining runs (or idle if the heap is empty). Always running the most frequent available letter is the right greedy choice. This takes O(answer · log 26) time: correct and fast enough, but more code and more ways to make a mistake than the formula.

## Counting formula

1. Count each letter in an array of 26.
2. `maxCount` = the largest count, `tiedForMax` = how many letters reach it.
3. Return `max((maxCount - 1) · (n + 1) + tiedForMax, tasks.length)`.

For `A A A B B C` with `n = 2`: `maxCount = 3`, `tiedForMax = 1`, so the frame is `2 · 3 + 1 = 7`: `A B C | A B idle | A`. For `A B A B C D E A` with `n = 1` the frame is `2 · 2 + 1 = 5`, but there are 8 tasks, so the answer is 8 and nobody idles.

## Complexity

- **Time:** O(m), where `m = tasks.length`: one pass over the tasks, plus two passes over 26 counters.
- **Space:** O(1): 26 counters.

## Pitfalls

- **Count all letters tied for the maximum.** With `X X Y Y` and `n = 3`, the last round holds both `X` and `Y`, so the answer is 6, not 5.
- **Don't forget `max(..., tasks.length)`.** When many distinct letters exist the formula undercounts, because the frame has fewer slots than there are tasks.
- **Rounds have `n + 1` slots, not `n`.** The letter itself takes one slot, then `n` more must pass before it repeats.
