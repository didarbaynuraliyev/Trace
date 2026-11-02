## How it works

Maintain a stack of bar indices whose heights are non-increasing from bottom to top. When bar `i` is taller than `height[stack.peek()]`, a basin has just found its right wall:

1. Pop `bottom` from `stack`. If `stack` is now empty, there is no left wall, so stop popping.
2. Let `left = stack.peek()`. The horizontal slab above `bottom` spans `width = i - left - 1` bars and has height `bounded = Math.min(height[left], height[i]) - height[bottom]`.
3. Add `width * bounded` to `water`, repeat while bar `i` beats the stack top, then push `i`.

## Complexity

- **Time:** O(n). Every bar index is pushed once and popped at most once.
- **Space:** O(n). On a strictly decreasing slope, `stack` holds all `n` indices (`2·10⁵` at the limit).

## Compared with the best approach

Whereas two pointers slice trapped water into vertical columns of width 1 in O(1) space, the monotonic stack slices it into horizontal layers and pays O(n) stack space plus extra boundary arithmetic (`i - left - 1`). Its advantage is that it processes `height` strictly left to right in one stream without needing random access to the right end of the array.
