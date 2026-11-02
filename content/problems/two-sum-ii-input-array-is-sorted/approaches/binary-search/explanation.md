## How it works

For each left index `i`, run a binary search over the sorted suffix `[lo, hi] = [i + 1, n - 1]`. At each midpoint `mid`, compare `sum = numbers[i] + numbers[mid]` against `target` (adding two elements avoids the `int` overflow that `target - numbers[i]` could hit at `±3·10⁹`), halving the search interval until `sum == target` or `lo > hi`.

## Complexity

- **Time:** O(n log n). Up to `n` outer iterations, each doing at most `⌈log₂ n⌉` midpoint checks—about `5.5·10⁶` probes at `n = 3·10⁵`.
- **Space:** O(1). Only `i`, `lo`, `hi`, `mid` and `sum`.

## Compared with the best approach

Binary search uses the sorted order for one partner at a time, then throws away what it learned about the right boundary and resets `hi = n - 1` on the next `i`. Two pointers remember that any right value too large for `numbers[i]` is also too large for every later `numbers[i'] >= numbers[i]`, turning `n` separate binary searches into one `O(n)` inward walk. Binary search is still handy when one element is fixed by an external query rather than a full scan.
