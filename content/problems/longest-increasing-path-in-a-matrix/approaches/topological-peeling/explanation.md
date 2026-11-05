## How it works

1. For every cell, count the side neighbours that hold a larger value: `larger[r][c]`. Cells with a count of 0 are peaks, and they go into the `ready` queue.
2. Process the queue one layer at a time and count the layers in `layers`. Peeling a cell lowers `larger` by one for each smaller neighbour, and a neighbour whose count drops to 0 joins the next layer.
3. A cell is freed only after its last larger neighbour is peeled, so its layer is 1 + the deepest layer among its larger neighbours, which is exactly the longest climb that starts there. The number of layers is the answer.

## Complexity

- **Time:** O(m · n). Every cell is counted once and enters the queue once, and each step looks at four neighbours.
- **Space:** O(m · n) for `larger` and the queue, which can hold a whole layer (every cell of a flat grid).

## Compared with the best approach

It is Kahn's topological sort on the arrows from smaller to larger cells, and it does the same O(m · n) work as the memo. Its advantage is that nothing recurses: on the 200 × 200 snake the memo's DFS nests 40,000 calls, which needs the judge's large stack, while peeling only uses a queue. The price is more code, and the recurrence hides behind the counting. Sorting the cells by value and filling the table from the largest value down also avoids recursion, but the sort adds a log factor.
