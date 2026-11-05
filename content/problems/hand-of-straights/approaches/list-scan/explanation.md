## How it works

1. If `hand.length % groupSize != 0`, return `false`.
2. Copy the hand into an `ArrayList<Integer> cards`, one entry per card, in hand order.
3. While `cards` is not empty, take `first = Collections.min(cards)`: the smallest card left must start a run.
4. For each `card` from `first` to `first + groupSize - 1`, call `cards.remove(Integer.valueOf(card))`. If it returns `false`, that card is missing, so return `false`. `Integer.valueOf` matters: `remove(card)` with a plain `int` would delete the card at *index* `card`.
5. Return `true` once the list is empty.

## Complexity

- **Time:** O(n²). `Collections.min` reads the whole list once per group, and every `remove` searches for its card and then shifts every card behind it one place left. On the stress test with 2·10⁵ cards that is about 2.5·10¹⁰ list steps.
- **Space:** O(n) for the list.

## Compared with the best approach

The greedy decisions are exactly the same; only the data structure differs. The `TreeMap` keeps each distinct number once with a count, so "smallest card left" is `firstKey()` and taking a card is lowering a count, both O(log n). The plain list stores every card separately and answers both questions by walking or shifting it. Sorting the list first would put the smallest card at index 0, but every removal would still shift the cards behind it, so it stays O(n²). The list version is fine for a hand of a few dozen cards, or as a first draft before you notice that counts are all you need.
