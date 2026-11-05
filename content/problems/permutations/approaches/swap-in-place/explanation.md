## How it works

1. `backtrack(start)` fills position `start`. `nums[0 … start − 1]` are already placed, and `nums[start …]` are the numbers still free.
2. For each `i` from `start`, swap `nums[i]` into position `start`, recurse with `start + 1`, then swap it back so the next `i` sees the same free numbers.
3. When `start == n`, copy `nums` into the answer.

## Complexity

- **Time:** O(n · n!). It has the same n! leaves as the best approach, each copied in O(n), and its loop visits only free numbers: 1,956 steps at `n = 6`.
- **Space:** O(n) for the recursion, besides the output. It needs no `used` array and no separate path.

## Compared with the best approach

It's a tie on time and space, and it even does less work. The used[] loop looks at all `n` indices in every call, 7,422 steps at `n = 6`, and 5,466 of them land on a number already in the path. The best approach is kept because it never touches `nums` and extends to Permutations II, where values repeat, with one extra condition after sorting: skip `nums[i]` when it equals `nums[i − 1]` and `used[i − 1]` is false. Swapping reorders the free numbers, so that neighbour check breaks, and each level needs a set of the values it already tried. Swapping is a fine choice when the values are distinct and the input may be reordered.
