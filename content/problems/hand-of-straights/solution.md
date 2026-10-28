## Intuition

Look at the smallest card in the hand, say `x`. In a run of consecutive numbers, every card except the first has a smaller neighbour in the same run. No card is smaller than `x`, so `x` can only be the **first** card of its run. With a fixed group size, that run is fully determined: `x, x + 1, …, x + groupSize - 1`.

So there is never a real choice. Build that run, remove its cards, and repeat with the new smallest card. If a needed card is missing at any point, no split exists.

## Brute force

Sort the cards into a list. Repeatedly take the first element and search for and delete each of the next `groupSize - 1` values. Each deletion from the middle of an array list shifts the elements behind it, so with `n = 2·10⁵` cards this is **O(n²)** time, and a backtracking search that tries different groupings is far worse.

## Greedy with an ordered map

1. If `hand.length % groupSize != 0`, return `false`.
2. Count the cards in a `TreeMap<Integer, Integer>`, which keeps keys sorted.
3. While the map is not empty, take `first = firstKey()`. For each `card` from `first` to `first + groupSize - 1`, decrement its count, removing the key when it reaches zero. If `card` is missing, return `false`.
4. Return `true`.

**Why taking the smallest card first is safe.** The argument above shows that *every* valid split must contain the run that starts at the current smallest card. Building it first doesn't rule out any split that could have worked, and what remains is a smaller hand of the same kind. Repeating the argument shows the greedy finds a split whenever one exists. When a card is missing, the run that the smallest card is forced into can't be completed, so the answer really is `false`.

For `[1, 2, 4, 5, 3, 7]` with `groupSize = 3`, the 1 forces `1, 2, 3`. The 4 is then smallest and forces `4, 5, 6`, but there is no 6, so the answer is `false`.

## Complexity

- **Time:** O(n log n). Counting costs O(log n) per card, and every card is later removed once with O(log n) map work.
- **Space:** O(n) for the map.

## Pitfalls

- **Count duplicates.** In `[1, 1, 2, 2, 3, 3]` with groups of 3, both 1s need their own run. A set would lose that.
- **Always start from the smallest card left.** Starting a run from an arbitrary card, such as the largest or the first in input order, can use up cards that the smallest card needed.
- **Check divisibility first.** It is a free early exit and keeps the main loop simple.
- **Sorting works too.** Sorting the hand and walking it with a hash map of counts gives the same O(n log n) bound.
