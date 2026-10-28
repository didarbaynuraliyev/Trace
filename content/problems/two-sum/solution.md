## Intuition

For a fixed `nums[i]`, its partner is fully determined: it must be `target - nums[i]`. So the real question at every step is *"have I already seen that value, and where?"*, which is exactly what a hash map answers in O(1).

## Brute force: O(n²)

Try every pair `i < j` and return the first one whose sum is `target`. It's correct, but with `n = 3·10⁵` that's about 4.5·10¹⁰ checks, far too slow.

## One pass with a hash map: O(n)

Walk the array once, keeping a map `seen` from value to index:

1. Compute `need = target - nums[i]`.
2. If `need` is in `seen`, the answer is `[seen.get(need), i]`.
3. Otherwise put `nums[i] → i` into `seen` and continue.

Because the pair is unique, the moment the second element of the pair is reached, the first one is already in the map.

## Complexity

- **Time:** O(n). Each lookup and insert is O(1) on average.
- **Space:** O(n) for the map.

## Pitfalls

- **Look up before you insert.** With `nums = [3, 1], target = 6`, inserting first would pair the 3 with itself.
- **Duplicates are fine.** For `[3, 3]` and `target = 6`, the first 3 is stored before the second one looks it up.
- **No overflow here:** values are at most 10⁹ in absolute value, so `target - nums[i]` fits in an `int`.
