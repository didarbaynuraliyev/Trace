## How it works

1. A recursive preorder walk `collect(node, column, row)` records a `Spot(column, row, order, value)` for every node. `order` is how many nodes were recorded before it.
2. Sort the spots by column, then row, then order. Preorder meets the nodes of one row from left to right, so `order` breaks ties between nodes that share a row and a column.
3. Walk the sorted spots and start a new list whenever the column changes.

## Complexity

- **Time:** O(n log n). The walk is O(n), but the sort compares about n·log₂ n pairs, roughly 1.7·10⁶ at n = 10⁵.
- **Space:** O(n) for the records, plus O(h) for the recursion, which reaches 10⁵ frames on a chain.

## Compared with the best approach

It's the most direct reading of the rules: compute every coordinate, then sort by them. The sort is only needed because depth-first order mixes rows. A breadth-first walk meets the nodes already in row order, so it can append to each column's list and skip the sort, the tie-break key and the deep recursion. Sorting is still the right tool if the rules change, for example if ties had to be ordered by value instead of position.
