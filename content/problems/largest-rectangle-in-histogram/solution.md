## Intuition

The best rectangle is as tall as some bar `b`, the shortest bar it covers. Given that height, it should be as wide as possible: it stretches left and right until it hits a bar **lower** than `b`. So the problem becomes: for every bar, find the nearest lower bar on each side.

A stack whose heights increase from bottom to top gives both walls at once. When a lower bar arrives at index `i`, it is the right wall for every taller bar on top of the stack. Below each of those bars on the stack sits the nearest lower bar to its left, which is the left wall.

## Brute force: O(n²)

For each bar, walk left and right while the neighbours are at least as tall, then compute `height × width`. Alternatively, try every pair of edges while keeping a running minimum. Either way it's about n² steps when the bars are all equal or keep rising, which is too slow for `2·10⁵` bars.

## Monotonic stack

Keep indices on a stack with strictly increasing heights. Go through `i = 0 … n`, where index `n` is an imaginary bar of height `0`:

1. **Measure taller bars.** While the top bar is at least as tall as `heights[i]`, pop it as `height`. The new top (or `-1` when the stack is empty) is `left`. Everything strictly between `left` and `i` is at least `height` tall, so the rectangle has width `i - left - 1`. Update `best`.
2. **Push `i`.** The stack stays increasing.

The final height-0 bar pops everything still on the stack, so every bar gets measured.

In `[2, 4, 5, 3, 1, 3]`, the 3 at index 3 pops the 5 (width 1, area 5) and then the 4. The 4's left wall is the 2 at index 0, so its rectangle covers indices 1 and 2: area 8. Next, the 1 at index 4 pops the 3. The 3's left wall is again index 0, so its rectangle spans indices 1 to 3: area 9, the answer.

## Complexity

- **Time:** O(n). Each index is pushed once and popped once.
- **Space:** O(n) for the stack when the heights keep rising.

## Pitfalls

- **Don't forget the end.** Without the imaginary 0 at index `n`, an increasing histogram like `[1, 2, 3, 4, 5]` never pops anything and you return 0.
- **The width uses the new top, not the popped index.** The rectangle of a popped bar reaches left past the bars that were popped before it, back to the nearest lower bar still on the stack.
- **Equal heights.** Popping on `>=` is fine. The earlier of two equal bars gets a too-narrow rectangle, but the later one gets the full width, so the maximum is still found.
- **Overflow.** `height × width` can reach 10⁴ · 2·10⁵ = 2·10⁹, which still fits in an `int`. Larger limits would need a `long`.
