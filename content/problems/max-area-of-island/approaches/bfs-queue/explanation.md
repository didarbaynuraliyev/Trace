## How it works

1. Scan the grid. When a cell is `1`, it starts an island nobody has measured: set it to `0`, put it in a `queue`, and set `size = 0`.
2. While the queue isn't empty, take a cell and add one to `size`. Every neighbour that is inside the grid and still `1` belongs to the same island: set it to `0` and queue it.
3. When the queue is empty, `size` is the island's area. Keep the largest in `best`.

Cells are sunk when they are queued, not when they leave the queue, so no cell is queued or counted twice.

## Complexity

- **Time:** O(m·n). Each cell is scanned once, and each land cell is queued and taken out once, with four neighbour checks.
- **Space:** O(m·n) in the worst case for the queue. Sinking in place replaces a visited array.

## Compared with the best approach

This is a tie. Both sink every cell once, and in the worst case the queue holds O(m·n) cells just as the recursion can go O(m·n) deep. The recursive DFS is shorter, because the area is simply its return value. The BFS needs its own queue and counter, but it never recurses. That matters: on the 300 × 300 snake stress test the DFS goes about 22,800 calls deep, which overflows a default Java thread stack (1 to 2 MB, depending on the platform). The judge gives user code a 256 MB stack, so the DFS is safe here, but outside it the BFS is the safer choice.
