## How it works

1. Pair each car's `position[i]` and `speed[i]` into `cars` and sort descending by position so cars closest to `target` come first.
2. Maintain a stack `fleets` (`Deque<Double>`) storing the arrival time of every fleet leader seen so far.
3. For each `car`, compute `arrival = (double) (target - car[0]) / car[1]`. If `fleets.isEmpty()` or `arrival > fleets.peek()`, push `arrival` as a new fleet; otherwise the car catches the fleet on top and merges into it.
4. Return `fleets.size()`.

## Complexity

- **Time:** O(n log n) to sort the `n` cars, followed by an O(n) pass.
- **Space:** O(n) for the `cars` array plus up to `n` boxed `Double`s in the `fleets` deque.

## Compared with the best approach

Notice that nothing is ever popped from `fleets`, and only `fleets.peek()` and `fleets.size()` are ever read—because every pushed arrival time is strictly larger than the previous one. Replacing the deque with `double slowest = 0` and `int fleets = 0` avoids allocating the stack and boxing up to `3·10⁵` `Double`s, reducing post-sort auxiliary space to O(1). Keeping the explicit stack still makes sense if a follow-up asks for every fleet's arrival time, or if you scan from back to front (farthest car first), where faster leaders ahead really do get popped.
