## How it works

1. Put the starting crates in a list `held`.
2. Walk the whole list. Open every crate that isn't `opened` yet and is unlocked or has its key in `haveKey`: add its coins, take its keys, and append its inner crates to the end of `held`.
3. If anything opened during the pass (`progress`), walk the whole list again. Stop after a pass that opens nothing.

## Complexity

- **Time:** O(n²) in the worst case. If each key lies in a crate that comes after the crate it opens in the list, every pass opens one crate, so there are up to n passes over up to n crates: about 10¹⁰ checks at n = 10⁵.
- **Space:** O(n) for `held` and the flags.

## Compared with the best approach

It's correct and easy to explain: keep trying until nothing changes. The waste is that every pass looks at every crate again, including crates opened long ago and locked crates whose keys are still missing. The queue version only looks at a crate when you get it or its key, the only two moments its status can change, so each crate costs O(1) instead of once per pass.
