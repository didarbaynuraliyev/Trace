## How it works

1. Start with `best = nums[0]`, because any single element is a valid block.
2. For every `start`, set `product = 1` and extend `end` one element at a time, multiplying `nums[end]` into `product`.
3. After each multiplication, `product` is the product of `nums[start..end]`, so update `best` with it.

## Complexity

- **Time:** O(n²). There are n·(n + 1)/2 blocks and each costs one multiplication: about 2·10¹⁰ at `n = 2·10⁵`.
- **Space:** O(1). Only `product`, `best` and the two indices.

## Compared with the best approach

The running product already saves a lot: multiplying each block from scratch would be O(n³). But every start re-multiplies what the previous start covered, and once a 0 is in the block, every further multiplication from that start is wasted. The best approach carries, for the blocks ending at each index, just the largest and the smallest product, so it does a constant amount of work per element instead of per block.
