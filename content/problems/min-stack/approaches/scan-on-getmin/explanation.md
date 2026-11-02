## How it works

Store only the pushed integers in a single `ArrayDeque<Integer>` `stack`. `push`, `pop` and `top` delegate directly to `stack`, while `getMin()` loops through every element currently in `stack` to find the smallest value.

## Complexity

- **Time:** O(1) for `push`, `pop`, `top`, and O(n) per `getMin()`. With `1.5·10⁵` pushes followed by `1.5·10⁵` `getMin()` calls, total work reaches `2.25·10¹⁰` steps.
- **Space:** O(n) for the stack itself (`O(1)` extra overhead beyond the stored items).

## Compared with the best approach

Scanning avoids storing any auxiliary minima, which would only pay off if `getMin()` were almost never called. Because a stack only mutates at its top, the minimum beneath any element never changes while that element lives on the stack—caching it makes `getMin()` O(1) as required.
