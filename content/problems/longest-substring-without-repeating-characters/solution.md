## Intuition

Keep a window `[left, right]` that never contains a repeat, and push `right` forward one character at a time. When the new character already occurs inside the window, every window that still includes that earlier copy is invalid. So you don't need to try those starts one by one: the left edge can jump straight to the position just after the earlier copy.

To make that jump instant, remember for each character the last index where you saw it.

## Brute force: O(n²) or worse

For each start, extend to the right with a set until a character repeats, and keep the longest run. When the answer is long, every start walks almost the whole window again: O(n · answer), which is O(n²) on long inputs with a large alphabet.

## Sliding window with last-seen indices

Walk `right` from left to right, keeping a map `lastSeen` from character to its latest index:

1. Look up `previous = lastSeen[s[right]]`.
2. If `previous ≥ left`, the character is already inside the window, so set `left = previous + 1`.
3. If `previous < left`, that copy has already left the window. It's stale, so ignore it.
4. Store `lastSeen[s[right]] = right` and update `best` with the window length `right - left + 1`.

In `"cadbzabcde"`, the window grows to `"cadbz"`. The second `a` (index 5) finds the first one at index 1 inside the window, so `left` jumps to 2. Later, `c` was last seen at index 0, left of the window, so nothing moves and the window grows to `"zabcde"`.

## Complexity

- **Time:** O(n). Each character is processed once and `left` only moves forward.
- **Space:** O(min(n, m)) for the map, where `m` is the number of distinct characters.

## Pitfalls

- **Ignore stale entries.** In `"abba"`, the final `a` was last seen at index 0, but the window already starts at index 2. Jumping to index 1 would move `left` backwards and count a window with two b's.
- **`left` only moves forward.** That's exactly what the `previous ≥ left` check guarantees.
- **Don't assume 128 or 256 characters.** The input can contain any `char`, so an `int[128]` table would go out of bounds. Use a map, or a table of size 65 536.
