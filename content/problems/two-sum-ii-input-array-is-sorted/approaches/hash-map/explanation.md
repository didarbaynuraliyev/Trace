## How it works

Walk `numbers` once from left to right while maintaining a map `seen` from each visited value to its 1-based index. At index `i`, compute `need = (long) target - numbers[i]` (using `long` so extremes like `target = 2·10⁹` and `numbers[i] = -10⁹` cannot overflow `int`); if `need` is already in `seen`, return `[seen.get(need), i + 1]`, otherwise record `numbers[i] → i + 1`.

## Complexity

- **Time:** O(n). One pass with an O(1) average hash lookup and insert per element.
- **Space:** O(n). Up to `n` boxed entries in `seen` (`3·10⁵` at the limit), violating the problem's O(1) extra-space requirement.

## Compared with the best approach

This is the optimal solution to unsorted Two Sum, where extra memory is the price of avoiding an O(n log n) sort. Here the input is *already* sorted, so allocating a hash table pays O(n) memory and boxing overhead for nothing: converging two pointers get the same O(n) time in a few primitive `int`s.
