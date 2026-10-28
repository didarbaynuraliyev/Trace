## Intuition

Hand out rooms the way a receptionist would: meetings arrive in order of their start time, and each one either reuses a room that has become free or gets a new room.

When a meeting arrives, which room should it try? The one that **becomes free earliest**. If even that room is still busy, every room is busy, and a new one is unavoidable. If it is free, reusing it never hurts, because the meeting has to go somewhere and any free room is as good as another for the meetings that come later. So you only ever need the smallest end time among the rooms, which is exactly what a min-heap gives you.

## Brute force: O(n²)

The number of rooms needed is the largest number of meetings running at the same moment. That maximum is always reached at some meeting's start, so for every meeting count how many meetings are running at its start (`start_j <= start_i < end_j`) and take the largest count. That compares every pair, about 4·10¹⁰ checks for `2·10⁵` meetings. Assigning each meeting to the first free room in a list is just as slow when many rooms are open.

## Min-heap of end times

1. Sort the meetings by start.
2. Keep a min-heap `ends` with the time each room in use becomes free.
3. For each meeting `[start, end]`:
   - If the heap is not empty and `ends.peek() <= start`, the earliest room is free. `poll` it: the meeting takes that room.
   - `offer(end)`: whichever room the meeting is in, it is busy until `end`.
4. Return `ends.size()`.

Each meeting adds one entry and removes at most one, so the heap grows by one exactly when a new room is opened. Its size at the end is the number of rooms.

With `[2,8], [9,11], [0,6], [7,12], [11,14]`, the start order is `[0,6], [2,8], [7,12], [9,11], [11,14]`. `[0,6]` opens room 1, heap `{6}`. `[2,8]`: 6 > 2, so room 1 is busy and room 2 opens, heap `{6, 8}`. `[7,12]`: 6 ≤ 7, so it reuses room 1, heap `{8, 12}`. `[9,11]`: 8 ≤ 9, reuse, heap `{11, 12}`. `[11,14]`: 11 ≤ 11, reuse, heap `{12, 14}`. Two rooms.

An equivalent approach sorts all starts and all ends separately and sweeps through them with two pointers, counting how many meetings are running.

## Complexity

- **Time:** O(n log n) for the sort and the heap operations.
- **Space:** O(n) for the heap.

## Pitfalls

- **A room is free at its end time.** Use `ends.peek() <= start`. With `<`, `[1,5]` and `[5,8]` would need two rooms.
- **Pop at most one room per meeting,** or track the maximum. With a `while` that pops every free room, the heap only holds the rooms busy right now, and its final size is no longer the answer.
- **Sort by start.** The receptionist argument only works if meetings arrive in time order.
