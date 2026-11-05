## How it works

1. Copy `nums` into a list `row`. `burstAll(row)` returns the most coins for bursting every balloon still in `row`.
2. For every position `i`, burst `row[i]` next. It pays `left · x · right`, where `left` and `right` are its neighbours in `row`, or 1 past either end. Remove it, recurse on what is left, and put it back.
3. `best` keeps the largest total. An empty row is worth 0.

## Complexity

- **Time:** O(n!). With k balloons left, a call makes k recursive calls, so there are 1 + n + n(n − 1) + … ≈ e·n! calls: 16 for 3 balloons, 9.9·10⁶ for 10, and more than 10³⁰⁸ for 300. Each call also shifts the list, which only multiplies the total by a constant.
- **Space:** O(n) for the list and up to n + 1 nested calls.

## Compared with the best approach

It follows the rules literally, so it is a good way to check tiny cases by hand. But it ignores that only the set of balloons still standing matters, not the order in which the others burst. Caching on that set would cut the work to 2ⁿ sets, still far too many for 300 balloons. The interval table goes further: once you choose which balloon bursts last, each side is a separate range with fixed walls, so n(n + 1)/2 ranges are enough.
