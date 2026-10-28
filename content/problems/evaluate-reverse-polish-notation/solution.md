## Intuition

In postfix notation an operator always applies to the two most recent values that haven't been used yet. Those can be plain numbers or results of earlier operators. "Most recent first" is a stack: numbers go on top, and an operator replaces the top two values with its result.

## Brute force: O(n²)

Find the first operator, combine the two values just before it, replace those three tokens by the result, and start over. Each rewrite shifts the rest of the list and the next search starts from scratch, so the work adds up to O(n²) for `n` tokens.

## Stack of operands

Scan the tokens once:

1. **Number:** push it. It waits for the operator that will use it.
2. **Operator:** pop `right`, then pop `left`, and push `left op right`.
3. **End:** a valid expression leaves exactly one value on the stack. Return it.

For `3 4 5 * -`: push 3, 4 and 5. `*` pops 5 and 4 and pushes 20. `-` pops 20 and 3 and pushes 3 - 20 = -17.

## Complexity

- **Time:** O(n). Every token is pushed and popped at most once.
- **Space:** O(n) for the stack. A run of numbers before any operator, like `1 2 3 4 + + +`, makes it as tall as half the input.

## Pitfalls

- **Pop order matters for `-` and `/`.** The first value you pop is the **right** operand. `3 10 -` is `3 - 10 = -7`.
- **`-` alone is an operator, but `-5` is a number.** Check for a one-character token before treating `-` as subtraction.
- **Truncate toward zero.** Java's integer `/` already does (`-7 / 2 == -3`). Don't use `Math.floorDiv`, and in languages whose `/` returns a float, truncate rather than floor.
