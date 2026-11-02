## How it works

For every index `i`, start a product at `1` and walk the whole array. Multiply in every `nums[j]` except the one at `j = i`. Store the result in `answer[i]`, then start over from `1` for the next index.

## Complexity

- **Time:** O(n²). Each of the n answers takes n − 1 multiplications, so at `n = 2·10⁵` that's about 4·10¹⁰.
- **Space:** O(1) extra. Only `product` and the two indices, besides the output array.

## Compared with the best approach

It's obviously correct, but every answer recomputes almost the same product from scratch. The best approach notices that "everything except `nums[i]`" is just the product on the left times the product on the right, and both can be carried along in one sweep each. The usual shortcut, dividing the total product by `nums[i]`, is ruled out by the problem, and it would break anyway: with a zero in the array you'd divide by zero.
