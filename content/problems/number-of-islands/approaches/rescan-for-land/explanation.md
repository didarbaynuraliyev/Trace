## How it works

1. `findLand` scans from `(0,0)`, row by row, and returns the first cell that is still `'1'`, or `null` when there is none.
2. While it finds land, add one to `islands` and call `sink`, a BFS that sets every cell of that island to `'0'`.
3. Call `findLand` again, starting from `(0,0)` again. Every island before the next `'1'` has already been sunk, so whatever it finds is the first cell of a new island.
4. When `findLand` returns `null`, return `islands`.

## Complexity

- **Time:** O((m·n)²) in the worst case. With k islands there are k + 1 passes of up to m·n reads each, so O(m·n · (k + 1)), and k can be about m·n / 2. The 1000 × 1000 checkerboard stress test has 500,000 one-cell islands, about 2.5·10¹¹ reads. Even the random stress test has about 87,000 islands, so about 4·10¹⁰ reads.
- **Space:** O(m·n) for the BFS queue in the worst case, the same as the best approach.

## Compared with the best approach

The sinking is identical. The only difference is where the scan picks up again. The best approach keeps its loop position, so each cell is read once and the whole map costs O(m·n). This version forgets it, so every island costs another walk over everything already sunk. With a handful of islands that's harmless, and "find some land, sink it, repeat" is a fine first sketch in an interview, as long as you then notice that the scan can carry on from where it stopped.
