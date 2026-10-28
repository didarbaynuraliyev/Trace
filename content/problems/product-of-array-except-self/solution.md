## Intuition

"Everything except `nums[i]`" is exactly *everything to the left of `i`* times *everything to the right of `i`*. Both are running products: the left product for `i + 1` is the left product for `i` times `nums[i]`. So one sweep in each direction is enough, and no division is needed.

## Brute force: O(n²)

For every `i`, multiply all `nums[j]` with `j ≠ i`. With `n = 2·10⁵` that is 4·10¹⁰ multiplications. The tempting shortcut, dividing the total product by `nums[i]`, is forbidden here and also fails when the array contains a zero.

## Prefix and suffix sweeps: O(n)

1. **Left sweep.** Keep `prefix = 1`. For `i = 0 … n−1`: set `answer[i] = prefix`, then `prefix *= nums[i]`. Afterwards `answer[i]` is the product of `nums[0..i−1]`.
2. **Right sweep.** Keep `suffix = 1`. For `i = n−1 … 0`: `answer[i] *= suffix`, then `suffix *= nums[i]`. This multiplies in the product of `nums[i+1..n−1]`.

For `[2, 3, 4, 5]`, the left sweep gives `[1, 2, 6, 24]`. The right sweep multiplies those by `[60, 20, 5, 1]`, giving `[60, 40, 30, 24]`.

The order inside each loop matters: the running product is used **before** `nums[i]` joins it, so `nums[i]` never ends up in its own answer.

## Complexity

- **Time:** O(n), two linear passes.
- **Space:** O(1) extra. Only `prefix` and `suffix` are added; the output array doesn't count.

## Pitfalls

- **Use, then update.** Swapping the two lines in either loop multiplies `nums[i]` into its own answer.
- **Zeros need no special case.** With one zero, only its own position gets a non-zero product. With two or more zeros, every answer is 0. Both cases fall out of the sweeps automatically.
- **Separate prefix and suffix arrays work too,** but cost O(n) extra memory. Reusing `answer` for the prefixes and a single `suffix` variable meets the follow-up.
