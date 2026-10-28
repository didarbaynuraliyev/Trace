## Intuition

Call a window *valid* when it contains every letter of `t` at least as often as `t` does. Growing a valid window keeps it valid, and shrinking an invalid one keeps it invalid. So two pointers are enough:

- move `right` forward until the window becomes valid;
- then move `left` forward for as long as it stays valid, recording each valid length.

Each pointer only moves forward, so the whole scan is linear.

## Brute force: O(n²)

For every start, extend to the right with letter counts until the substring covers `t`, and keep the shortest. Starts that never find a valid window run to the end of `s`, so the total is O(n²). For `n = 3·10⁵` that's around 10¹⁰ steps.

## Sliding window with `have` and `need`

Comparing two count maps on every step would cost O(alphabet). Instead, keep one number:

- `need` is the number of **distinct** letters in `t`;
- `have` is how many of them the window currently covers with a high enough count.

The window is valid exactly when `have == need`, and `have` changes only when a count crosses its target:

1. **Add `s[right]`.** If it's a letter of `t`, increment `window[c]`. If the count just *reached* `target[c]`, then `have++`. Going past the target changes nothing.
2. **While `have == need`:** if `right - left + 1` beats the best length, record `left` and the length. Then remove `s[left]`. If its count falls *below* `target[c]`, then `have--`. Move `left` forward.

In `"XAYBZCAB"` with `t = "ABC"`, the window first becomes valid at `"XAYBZC"`. Dropping `X` keeps it valid (`"AYBZC"`, length 5), but dropping `A` breaks it. Growing to the next `A` makes `"YBZCA"` valid. Shrinking gives `"BZCA"`, and after the final `B`, it gives `"CAB"`.

## Complexity

- **Time:** O(n + m). Building `target` takes O(m), and each index of `s` enters and leaves the window once.
- **Space:** O(k) for the two maps, where `k` is the number of distinct letters in `t`.

## Pitfalls

- **Repeated letters in `t`.** `have` counts a letter only once its window count reaches the full target. With `t = "AAB"`, one A isn't enough.
- **Record before you shrink.** Inside the loop the window is valid, so record it first, then remove `s[left]`.
- **Comparing `Integer` objects with `==`** works only for small values in Java. Use `equals`, or `int` arrays.
- **No valid window:** keep a sentinel such as `Integer.MAX_VALUE` for the best length and return `""` if it never changes.
