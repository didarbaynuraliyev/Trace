## How it works

1. Copy every start into `starts` and every end into `ends`, and sort both arrays on their own.
2. Walk through `starts` with `s`. `e` points at the earliest end that hasn't freed a room for anyone yet.
3. If `ends[e] <= starts[s]`, some meeting is over by the time this one starts, so its room is free: reuse it and move `e` forward. Otherwise every room is busy and `rooms++`.
4. Return `rooms`. Each meeting either reuses a room (`e` moves) or opens one (`rooms` grows).

## Complexity

- **Time:** O(n log n) for the two sorts. The sweep is O(n).
- **Space:** O(n) for the two copies.

## Compared with the best approach

It is a tie: O(n log n) time and O(n) space, and it usually runs faster, because sorting two `int` arrays is cheaper than sorting `int[]` objects and keeping boxed `Integer`s in a heap. The price is that starts and ends are separated: the sweep knows how many rooms are busy, but not which meeting is in which room. The heap version follows real rooms, so it extends to follow-ups that need the assignment itself, such as which room hosts the most meetings. If only the count is asked for, this is an excellent answer.
