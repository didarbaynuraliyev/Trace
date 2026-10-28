There are `n` balloons in a row, and balloon `i` shows the number `nums[i]`. You burst them one at a time until none are left.

Bursting a balloon pays `L · x · R` coins, where `x` is its own number and `L` and `R` are the numbers on the nearest balloons **still unburst** to its left and right. If there is no balloon left on a side, use `1` for that side. Once a balloon bursts, the balloons on either side of it become neighbours.

Choose the order of bursts to collect as many coins as possible, and return that maximum.

### Constraints

- `1 ≤ nums.length ≤ 300`
- `0 ≤ nums[i] ≤ 100`
