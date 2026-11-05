## How it works

1. Take each index `i` in turn.
2. Set `count = 0` and scan the whole array with `j`, adding 1 whenever `nums[j] == nums[i]` (that includes `nums[i]` itself).
3. If `count == 1`, nothing else holds that value, so return `nums[i]`. Otherwise it has a partner: move on to the next `i` and start counting from 0 again.

## Complexity

- **Time:** O(n²). Every index costs a full scan of `n` numbers. When the lone value comes last, that is `n · n`, about 9·10¹⁰ comparisons at `n = 3·10⁵`.
- **Space:** O(1), just `count` and the two indices.

## Compared with the best approach

It's the most direct reading of the statement, and the judge proves it times out on the large stress test. Nothing learned in one scan is reused: a value with a partner is counted again from scratch at its second index. XOR folds every number into one running `int` in a single pass, so pairs cancel without anyone looking for them. This version is only reasonable for a handful of numbers.
