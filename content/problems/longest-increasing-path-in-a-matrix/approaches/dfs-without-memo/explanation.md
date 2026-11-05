## How it works

1. `longestFrom(r, c)` starts at `longest = 1`. For every side neighbour with a strictly larger value, it takes `longest = max(longest, 1 + longestFrom(neighbour))`.
2. The main loop calls it from every cell and keeps the maximum in `best`.
3. Nothing is stored. Values strictly increase along a path, so the recursion can't loop, but every call walks the whole tree of climbs above its cell again.

## Complexity

- **Time:** O(m·n · 3^(m·n)) in the worst case. Every call is one increasing path (a start cell and a sequence of steps), and after the first step a path has at most 3 directions to go on. On the 200 × 200 snake stress test, where every row is larger than the row above it, there are more than 10³⁰⁸ such paths.
- **Space:** O(m · n) for the recursion, which nests one call per cell of the current path: 40,000 deep on the snake.

## Compared with the best approach

It is the same recurrence, and on random noise, where climbs are short, it even finishes: a 200 × 200 grid of random values takes a few hundred thousand calls. But the longest climb out of a cell never changes, and this version forgets it, so every search that passes through a cell explores everything above it again. The memo stores the number the first time and turns every later visit into a lookup, which makes the work O(m · n).
