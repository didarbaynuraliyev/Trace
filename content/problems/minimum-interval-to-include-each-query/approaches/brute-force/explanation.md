## How it works

1. For each query `q = queries[k]`, start with `best = -1`, meaning no interval containing `q` has been found yet.
2. Read every interval. It contains `q` when `interval[0] <= q && q <= interval[1]`. If it does, its size is `interval[1] - interval[0] + 1`, and it becomes `best` when `best` is still `-1` or the size is smaller.
3. Write `answer[k] = best`. The queries are handled in their given order, so no index bookkeeping is needed.

## Complexity

- **Time:** O(n·q). Every query reads all n intervals: 10¹⁰ checks at 10⁵ intervals and 10⁵ queries.
- **Space:** O(1) besides the answer array.

## Compared with the best approach

It is the statement turned into two loops, and it answers each query independently, which is handy when queries arrive one at a time and can't be sorted first. But nothing carries over from one query to the next, so an interval that ended long ago is read again for every later query. Sorting the queries lets the best approach add each interval once, when the sweep reaches its start, and throw it away for good once it has ended, which brings the cost down to the sorts and O(log n) per heap operation.
