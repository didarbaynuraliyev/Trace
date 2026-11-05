## How it works

1. `add` appends a copy of the point to the list `points` (repeats stay as separate entries) and increments its count in `counts`.
2. `count(qx, qy)` tries every ordered pair `(a, b)` of stored copies. The pair fits when `a` is in the query's column (`a.x == qx`, `a.y != qy`), `b` is in its row (`b.y == qy`), and both are the same distance from the query.
3. The query, `a` and `b` fix the fourth corner, `(b.x, a.y)`, so each fitting pair adds `counts[(b.x, a.y)]`. Duplicates take care of themselves: every copy of `a` and of `b` forms its own pair.

## Complexity

- **Time:** O(1) for `add`, O(N²) for `count`, where N is the number of points added so far, copies included. With 1500 points stored, each query checks 2.25·10⁶ pairs, and 1500 queries make 3.4·10⁹.
- **Space:** O(N): one list entry per copy, plus the count map.

## Compared with the best approach

It guesses two corners where one is enough. Once the diagonal corner is chosen, both other corners are forced, so the best approach loops once over the distinct points and multiplies three counts: at most 900 points per query in the large tests, against 2.25·10⁶ pairs here. Checking pairs is a reasonable first idea while only a handful of points are stored, and it shows why the counts multiply, but the judge stops it on the first large session.
