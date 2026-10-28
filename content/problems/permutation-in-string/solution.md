## Intuition

A rearrangement of `s1` has the same length as `s1` and the same count of every letter. So slide a window of exactly `s1.length` letters across `s2` and ask whether its letter counts match. Neighbouring windows differ by just two letters, one entering on the right and one leaving on the left, so the comparison can be updated instead of redone.

## Brute force: O(n · m)

For every start in `s2`, count the letters of the next `m = s1.length` characters and compare with the counts of `s1` (or sort both and compare). That's `m` work for each of about `n` windows: around 10¹⁰ steps when both strings are about 10⁵ long.

## Sliding window with a "missing" counter

Keep one array `need`: how many more of each letter the window still needs. Start with the counts of `s1`, and keep `missing`, the number of letters of `s1` the window doesn't cover yet.

1. **Letter enters** (`s2[right]`): if `need[letter] > 0` it fills a gap, so `missing--`. Either way `need[letter]--`. A negative value means the window holds a surplus of that letter.
2. **Letter leaves** (`s2[right - m]`, once the window is longer than `m`): `need[letter]++`. If the value is now positive, the window just lost a letter it needed, so `missing++`. If it's still ≤ 0, the letter was surplus and nothing is lost.
3. If `missing == 0`, the window has exactly the letters of `s1`.

In `"lovetoeat"` with `s1 = "tea"`, the window `"vet"` misses only the `a`. When `"eat"` is reached, every needed letter is covered and no surplus remains.

Why does `missing == 0` mean an exact match? The window has exactly `m` letters, and none of the `m` needed letters is missing. So there's no room left for a surplus.

## Complexity

- **Time:** O(n + m). Each letter of `s2` enters and leaves the window once.
- **Space:** O(1). 26 counters.

## Pitfalls

- **Counts matter, not just presence.** `"aab"` needs two a's. A window like `"bab"` has the right letters but the wrong counts.
- **Remove the letter that falls out,** at index `right - m`, before checking. Otherwise the window has `m + 1` letters.
- **`s1` longer than `s2`** simply never reaches `missing == 0`, so the answer is `false` with no special case needed.
