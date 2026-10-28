You hold a hand of cards, where `hand[i]` is the number written on the `i`-th card. You want to split **all** of the cards into groups so that every group has exactly `groupSize` cards and its numbers are **consecutive**, such as `4, 5, 6` for `groupSize = 3`.

Return `true` if such a split exists, and `false` otherwise. Each card belongs to exactly one group, and cards with the same number count separately.

### Constraints

- `1 ≤ hand.length ≤ 2·10⁵`
- `0 ≤ hand[i] ≤ 10⁹`
- `1 ≤ groupSize ≤ hand.length`

### Follow-up

Sorting the cards into a list and deleting each used card from it costs O(n²) in the worst case. Can you do it in O(n log n)?
