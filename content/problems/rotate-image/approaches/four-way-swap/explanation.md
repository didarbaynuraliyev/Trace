## How it works

1. Treat the grid as rings: `layer` 0 is the outer ring, and its last row and column are `last = n - 1 - layer`.
2. For each `i` from `layer` to `last - 1`, four cells form one cycle: top `(layer, i)`, right `(i, last)`, bottom `(last, mirror)` and left `(mirror, layer)`, with `mirror = n - 1 - i`. A clockwise turn moves each of them to the next one.
3. Save the top value in `temp`, then move left → top, bottom → left, right → bottom, and finally `temp` → right.
4. Move inward one layer and repeat while `layer < n / 2`. For odd `n` the centre cell never moves.

## Complexity

- **Time:** O(n²). There are ⌊n² / 4⌋ cycles of four writes each, so every moved cell is written exactly once: 400 writes at `n = 20`.
- **Space:** O(1): one `temp`.

## Compared with the best approach

This is a tie on complexity, and in raw work it is even slightly ahead: it writes each cell once, while transpose + reverse writes about 2n² cells (780 against 400 at `n = 20`). The best approach is kept for clarity. Each of its steps is a plain mirror with one obvious index pair, whereas every cycle here needs four index pairs to line up, and an off-by-one in `mirror` or `last` silently scrambles the picture. If you can write these four lines reliably, this is a fine answer, and the same ring-by-ring idea is what you'd use to rotate a grid by moving each value only once.
