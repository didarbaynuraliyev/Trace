## How it works

1. Count each letter's frequency in `freq[26]` and push every positive count into `maxHeap`.
2. Keep a FIFO `cooldown` queue of `{remainingCount, readyTime}` pairs.
3. Advance `time` one unit per iteration:
   - If the front of `cooldown` has `readyTime == time`, move its `remainingCount` back into `maxHeap`.
   - If `maxHeap` is non-empty, pop the largest remaining count, decrement it, and if still positive, enqueue `{remaining, time + n + 1}` into `cooldown`; otherwise this tick is an idle unit.
4. Stop once both `maxHeap` and `cooldown` are empty and return `time`.

## Complexity

- **Time:** O(time · log 26) = O(m · n). In the worst case (`10⁴` identical tasks with `n = 100`), `time` reaches ~`10⁶` ticks, each doing O(1) queue checks and O(log 26) heap updates.
- **Space:** O(1), since at most 26 task types live across `freq`, `maxHeap`, and `cooldown`.

## Compared with the best approach

Simulating the processor tick by tick with a max-heap and cooldown queue is the most direct way to see *why* running the highest remaining count first is optimal, and unlike the closed-form formula it can easily emit an actual valid schedule or handle tasks that arrive dynamically over time. When only the minimum total length is asked for, the O(m) counting formula skips up to `10⁶` simulated idle ticks completely.
