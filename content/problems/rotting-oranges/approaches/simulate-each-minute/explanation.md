## How it works

1. Scan the whole grid. Every fresh orange with a rotten neighbour (a `2`) becomes `3`, which means "spoiled this minute".
2. If the scan changed nothing, stop. Otherwise a second pass turns every `3` into `2`, and `minutes` goes up by one.
3. Repeat. The `3` is what keeps minutes apart: an orange spoiled earlier in the same scan isn't a `2` yet, so it can't pass the rot on until the next minute.
4. Once a scan changes nothing, return `-1` if any fresh orange is left, otherwise `minutes`.

## Complexity

- **Time:** O((m·n)²). Each minute scans all m·n cells, and a long winding line of oranges needs about m·n / 2 minutes. The 300 × 300 snake stress test takes about 45,000 minutes of 90,000 cells each, around 4·10⁹ checks.
- **Space:** O(1) extra. The `3` marker lives in the grid itself.

## Compared with the best approach

It follows the statement literally, so it's easy to get right, and on a small crate it's perfectly fine. But most of every scan is wasted: settled cells and oranges far from the rot are checked again each minute. The BFS keeps exactly the oranges that spoiled last minute in a queue, so each orange is handled once and the total is O(m·n).
