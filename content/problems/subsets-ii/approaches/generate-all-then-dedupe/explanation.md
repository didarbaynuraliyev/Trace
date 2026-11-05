## How it works

1. Sort `nums`, so every subset is built in ascending order and two ways of choosing the same values produce equal lists.
2. Run the plain Subsets search: `build(index, path)` puts `nums[index]` in, recurses, takes it out and recurses again. At `index == n` it adds a copy of `path` to the `HashSet` `seen`.
3. `seen.add` ignores a list equal to one already stored, so each distinct subset is kept once. Return the set's lists.

## Complexity

- **Time:** O(n · 2ⁿ). It always builds all `2ⁿ` subsets and copies and hashes each one, however many values repeat. Sorting adds O(n log n).
- **Space:** O(2ⁿ) besides the output for the set's entries, plus O(n) for the path and the recursion. Every repeat is also allocated before the set turns it away.

## Compared with the best approach

It's the natural first idea: reuse Subsets and let a set clean up. But every repeat is still built, copied and hashed. With ten equal numbers it builds 1,024 subsets to keep 11 and throws 1,013 away, while the same-depth skip makes exactly 11 calls. With five pairs, `[1, 1, 2, 2, 3, 3, 4, 4, 5, 5]`, it still throws away 781 of 1,024. The skip never builds a repeat in the first place, and it needs no set. The sort matters here too: without it, `[1, 3]` and `[3, 1]` would be different lists and both would be kept.
