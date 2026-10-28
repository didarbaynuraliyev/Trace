## Intuition

The backwards order is a gift: the heads are the ones digits, which is exactly where column addition starts. Walk both lists side by side, add the two digits plus whatever was carried from the previous column, write down the last digit of that sum and carry the rest.

## Brute force: convert, add, convert back

Read each list into a number, add them, and turn the result back into a list. It is short, but a list can hold 100 digits and a `long` stops at 19. You would need `BigInteger`, which does the same column addition for you, with extra conversions on both sides.

## Column addition with a carry

Keep a dummy head so the first digit is attached the same way as every other one, a `tail` pointer to the end of the answer, and `carry = 0`.

While `l1` has a node, `l2` has a node, or `carry` is not 0:

1. Start with `sum = carry`.
2. Add `l1.val` and step `l1` forward if `l1` is not null; do the same for `l2`. A list that ran out simply counts as 0.
3. `carry = sum / 10` and the new digit is `sum % 10`.
4. Attach the digit after `tail` and move `tail`.

For `347 + 85` (lists `7 → 4 → 3` and `5 → 8`): 7 + 5 = 12 writes 2 and carries 1; 4 + 8 + 1 = 13 writes 3 and carries 1; 3 + 1 = 4 writes 4. The answer is `2 → 3 → 4`, which is 432.

## Complexity

- **Time:** O(max(m, n)). Each column is handled once, plus at most one extra column for the final carry.
- **Space:** O(1) besides the answer list itself.

## Pitfalls

- **Keep looping while `carry` is not 0.** `99 + 1` needs a third node for the leftover carry; stopping when both lists are empty would return `0 → 0`.
- **Lists of different lengths.** Treat a finished list as 0 instead of stopping when either list ends.
- **The dummy head.** Without it, the first digit needs a special case; with it, return `dummy.next`, not `dummy`.
