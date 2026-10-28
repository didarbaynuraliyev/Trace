You have a pile of stones, and `stones[i]` is the weight of the `i`-th stone. Play the following game until at most one stone is left:

- Take the **two heaviest** stones and smash them together. Say they weigh `x ≤ y`.
- If `x == y`, both stones are destroyed.
- Otherwise the lighter stone is destroyed and the heavier one shrinks to weight `y - x` and goes back into the pile.

Return the weight of the stone that remains, or `0` if no stones are left.

### Constraints

- `1 ≤ stones.length ≤ 30`
- `1 ≤ stones[i] ≤ 1000`
