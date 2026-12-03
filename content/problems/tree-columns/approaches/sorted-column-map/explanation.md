## How it works

1. Run the same breadth-first walk as the best approach: every queue entry carries its node's column, with `column − 1` for a left child and `column + 1` for a right child.
2. Append each polled value to `byColumn[column]`, where `byColumn` is a `TreeMap`. Breadth-first order keeps every list top to bottom.
3. The `TreeMap` keeps its keys sorted, so `byColumn.values()` already lists the columns from left to right.

## Complexity

- **Time:** O(n log n). Each of the n lookups walks a red-black tree of w columns, about log₂ w comparisons. A long path that keeps turning left can create close to 10⁵ columns, so w can be as large as n.
- **Space:** O(n) for the lists and the queue, plus one tree node per column.

## Compared with the best approach

It's short and hard to get wrong, which makes it a fine first answer. But the sorted map pays O(log w) per node to keep an order that needs no work at all: columns have no gaps, so a hash map plus the leftmost column gives every column's position directly. The best approach does the same walk in O(n).
