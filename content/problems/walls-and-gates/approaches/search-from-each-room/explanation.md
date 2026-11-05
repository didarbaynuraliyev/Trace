## How it works

1. Scan the grid. For every room that still holds `2147483647`, call `nearestGate(rooms, r, c)`.
2. `nearestGate` runs a breadth-first search from that one room, with its own `seen` set and its own `queue` of `{row, col, distance}`. It walks through anything that isn't a wall.
3. The first time a neighbour turns out to be a gate, the search returns `cell[2] + 1`. Breadth-first order means no gate can be closer. If the queue runs dry first, no gate is reachable and it returns `2147483647`.
4. The result is written into `rooms[r][c]`, and the scan moves on to the next room. That room starts a brand-new search.

## Complexity

- **Time:** O((m·n)²). Each of up to m·n rooms can search up to m·n cells. On the 1000 × 1000 stress test with a gate in every row of column 0, a room in column `c` searches a diamond of about 2c² cells before it meets a gate. That adds up to about 4·10¹¹ cell visits.
- **Space:** O(m·n) for one search's `seen` set and queue.

## Compared with the best approach

It answers exactly the question the statement asks, one room at a time, so it's the natural first idea. But neighbouring rooms have almost the same nearest gate, and every search walks the same corridors again: the red cells in the animation are the repeated work. The multi-source BFS turns the search around and starts from all gates at once, so each cell is reached once, from its nearest gate. This version is only fine on a tiny floor plan or when you need the distance for a single room.
