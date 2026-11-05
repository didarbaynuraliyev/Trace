## How it works

1. Allocate `bits` with `n + 1` zeros. `bits[0] = 0` is already right.
2. For each `i` from 1 to `n`, copy it into `x` and peel off its bits: add `x & 1` to `bits[i]`, then drop that bit with `x >>= 1`, until `x` is 0.
3. Return `bits`.

## Complexity

- **Time:** O(n log n). Number `i` takes one step per binary digit, about log₂ i of them. At `n = 10⁵` that adds up to about 1.6·10⁶ steps, against 10⁵ lookups for the DP.
- **Space:** O(1) besides the output.

## Compared with the best approach

It's the direct answer and reuses the Number of 1 Bits loop, but it ignores the table it is filling: by the time it reaches `i`, `bits[i >> 1]` already knows every bit of `i` except the last one. The DP turns each entry into one lookup and one addition. At these limits that's about 16 times less work, but both versions finish in a few milliseconds, so the judge accepts both and can't tell them apart. Erasing bits with `x &= x - 1` in the inner loop would cut the steps to one per 1-bit (about 8·10⁵ at `n = 10⁵`), but it's still O(n log n) and still recounts what the table knows.
