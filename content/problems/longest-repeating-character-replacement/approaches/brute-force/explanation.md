## How it works

For every starting index `i`, allocate a fresh `int[26]` array `counts` and extend `j` to the end of `s`. Update `counts[s.charAt(j) - 'A']` and `maxFreq`, and whenever `(j - i + 1) - maxFreq <= k`, update `best`.

## Complexity

- **Time:** O(n²). Every pair `i ≤ j < n` is visited—`n·(n + 1)/2 ≈ 2·10¹⁰` substrings at `n = 2·10⁵`.
- **Space:** O(1). A 26-slot frequency array and a few scalars.

## Compared with the best approach

Starting `j` back at `i + 1` throws away all the counts accumulated during the previous pass. Because shrinking an invalid window can never make an earlier invalid suffix valid without new characters on the right, a sliding window keeps `left` and `right` moving strictly forward in O(n) total steps.
