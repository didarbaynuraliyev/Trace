## Intuition

Two strings are anagrams when they contain the same letters the same number of times; the order is irrelevant. So instead of rearranging anything, describe each string by its letter counts. With only 26 possible letters, those counts fit in a fixed `int[26]`.

## Brute force: O(n log n)

Sort the characters of both strings and compare the results. It's short and correct, but sorting costs O(n log n) and allocates two character arrays. An even more naive version, finding and removing each letter of `s` from `t` one by one, is O(n²).

## Count up, then spend: O(n)

1. If `s.length() != t.length()`, return `false`.
2. For every letter of `s`, increment `count[c - 'a']`. Now `count` is the stock of letters that `s` provides.
3. For every letter of `t`, decrement its counter. If it goes **below zero**, `t` needs that letter more often than `s` has it: return `false`.
4. Otherwise return `true`.

Why is step 4 safe without checking the counters again? After both loops the counters add up to `|s| − |t| = 0`. None of them is negative, so all of them are exactly 0.

For `apple` and `paper`, the stock is `a1 e1 l1 p2`. Spending `p, a, p, e` leaves `l1`, and then `r` drops to −1, so the answer is `false`.

## Complexity

- **Time:** O(n), one pass over each string.
- **Space:** O(1), always 26 counters regardless of the input size.

## Pitfalls

- **Check the lengths first.** Without it, `s = "ab"` and `t = "a"` would pass the spending loop and wrongly return `true`.
- **Index with `c - 'a'`,** not with `c` itself, or you'll need an array of size 123.
- **Unicode (follow-up):** with an unbounded alphabet, replace the array by a `HashMap<Character, Integer>` (or code points to counts). The algorithm stays the same and is still O(n).
