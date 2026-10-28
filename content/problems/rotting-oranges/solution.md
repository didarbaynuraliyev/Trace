## Intuition

The rot is a breadth-first search that starts from every rotten orange at the same time. Minute `k` spoils exactly the oranges at distance `k` from the nearest rotten one, so the answer is the number of BFS levels needed to reach the last fresh orange. If some fresh orange is never reached, the answer is `-1`.

## Brute force: simulate the crate

Every minute, scan the whole grid, find every fresh orange that touches an orange that was already rotten when the minute began, and spoil it. Stop when nothing changes. Each minute costs O(m·n), and on a long winding row of oranges the rot needs about m·n / 2 minutes. That makes it **O((m·n)²)**, around 4·10⁹ steps for a 300 × 300 snake.

## Multi-source BFS by levels

1. Scan once. Queue every rotten orange and count the fresh ones in `fresh`.
2. While `fresh > 0` and the queue isn't empty:
   - Add one to `minutes`.
   - Take exactly as many oranges as the queue holds right now. Those are the ones that went bad last minute, or the original rotten ones in minute 1.
   - For each, turn every fresh neighbour into `2`, push it onto the queue and decrease `fresh`.
3. Return `minutes` if `fresh == 0`, otherwise `-1`.

In the first example, minute 1 starts with `(0,0)` and `(3,4)` in the queue. They spoil four oranges, and exactly those four make up the queue at the start of minute 2. Freezing the queue size at the start of a minute is what keeps one minute separate from the next.

## Complexity

- **Time:** O(m·n). Every orange is queued at most once and checks four neighbours.
- **Space:** O(m·n) for the queue in the worst case.

## Pitfalls

- **Freeze the level size.** Read `queue.size()` once before the inner loop. Otherwise oranges spoiled this minute also spread this minute.
- **Don't count an extra minute.** Looping while the queue is non-empty, without checking `fresh > 0`, adds one empty minute at the end.
- **No fresh oranges means 0**, even if there is nothing rotten. Fresh oranges with nothing rotten means `-1`.
- **Mark when you push.** Set the cell to `2` as soon as it's queued so no orange is queued twice.
