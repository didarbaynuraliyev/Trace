## How it works

1. Start a piece at `start` with `end = start`.
2. Walk `i` from `start` while `i <= end`. For each letter `s[i]`, scan every position `j` after `end` to the end of the string. Each copy of `s[i]` found there moves `end` to `j`, so after the scan `end` is at least the last copy of `s[i]`.
3. When `i` passes `end`, no letter of the piece appears later: record `end - start + 1` and start the next piece at `end + 1`.

It is the same greedy rule as the best approach, just without remembering where each letter's last copy is.

## Complexity

- **Time:** O(n²). Every letter of a piece scans the whole rest of the string, and the same positions are scanned again for every letter. With 26 equal pieces of about 19 letters, `n = 500` takes about 1.2·10⁵ comparisons.
- **Space:** O(1) besides the output.

## Compared with the best approach

The scan answers one question again and again: "where is the last copy of this letter?" There are only 26 letters, so the best approach answers it for all of them in one pass and stores the answers in `last`. After that each position costs O(1), and the whole job is two passes. The rescan is accepted here only because `s` has at most 500 letters. It is a fine first draft, because it shows the stretching rule on its own before you add the table that makes it fast.
