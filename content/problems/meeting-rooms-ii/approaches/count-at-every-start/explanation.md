## How it works

1. The rooms needed equal the largest number of meetings running at the same moment: that many must be held at once, and handing out rooms in start order never needs more.
2. That peak always begins when some meeting starts, because the count only goes up at a start. So it is enough to look at every meeting's start time.
3. For each `meeting`, scan every `other` meeting and count it as running when `other[0] <= meeting[0] && meeting[0] < other[1]`. A meeting that ends exactly at the start is over, so it doesn't count.
4. `rooms` is the largest `running` count seen.

## Complexity

- **Time:** O(n²). Every start rechecks all n meetings: 4·10¹⁰ checks at `n = 2·10⁵`.
- **Space:** O(1). Nothing is copied or sorted.

## Compared with the best approach

It explains what the answer is, a peak of overlapping meetings, and needs no data structure at all. But neighbouring starts see almost the same set of running meetings, and every count is rebuilt from scratch. The heap keeps that set alive between meetings: sorted by start, each meeting only adds its end and drops at most one finished room. Assigning each meeting to the first free room in a plain list is slow for the same reason, since with many rooms open each meeting scans them all. The count is fine for a few dozen meetings, or to check a faster solution in a test.
