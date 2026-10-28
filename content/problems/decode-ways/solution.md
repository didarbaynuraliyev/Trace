## Intuition

Look at how a decoding of the first `i` digits ends. Its last letter is either the single digit `s[i-1]` or the pair `s[i-2..i)`. Nothing else is possible, because letter codes have one or two digits. So the decodings of a prefix split cleanly into two groups:

- the ones ending in a one-digit letter: any decoding of the first `i - 1` digits, followed by `s[i-1]` (allowed only if that digit isn't `0`);
- the ones ending in a two-digit letter: any decoding of the first `i - 2` digits, followed by the pair (allowed only if the pair is between `10` and `26`).

The count for a prefix is the sum of two counts for shorter prefixes. That's a recurrence, and everything below is about evaluating it efficiently.

## Brute force: plain recursion, O(2ⁿ)

Write `count(i)` = decodings of the suffix starting at `i`. At each position, try a one-digit letter and recurse on `i + 1`, then try a two-digit letter and recurse on `i + 2`. Reaching the end counts as one decoding.

This is correct, but it makes a separate call for every decoding it walks through. For `"1111…1"` the number of calls grows like the Fibonacci numbers: 45 ones already produce about 1.8·10⁹ decodings. A string that fails late, like 49 ones and twos, then `30`, then 49 more, has answer 0, yet the recursion still explores roughly 10¹⁰ partial cuts before discovering that `30` can't be decoded.

## Memoization: O(n)

`count(i)` depends only on `i`, so the exponential tree recomputes the same few values over and over. Cache them in an array of size `n + 1`: the first call for each `i` does the work, and every later call returns instantly. There are `n + 1` distinct states and each does O(1) work, so the total is O(n), plus O(n) recursion depth.

## Bottom-up table

Flip the recursion around and fill a table from left to right. Let `dp[i]` be the number of decodings of the first `i` digits.

1. `dp[0] = 1`: the empty prefix has one decoding, the empty message. This is what makes "a whole prefix is a single letter" count as 1.
2. For `i = 1 … n`:
   - if `s[i-1] != '0'`, add `dp[i-1]`;
   - if `i ≥ 2` and `10 ≤ s[i-2..i) ≤ 26`, add `dp[i-2]`.
3. Return `dp[n]`.

For `"2326"`: `dp = [1, 1, 2, 2, 4]`. At `i = 2` both the single `3` and the pair `23` work, so `dp[2] = dp[1] + dp[0] = 2`. At `i = 3` the pair `32` is too large, so `dp[3] = dp[2] = 2`. At `i = 4` both `6` and `26` work: `dp[4] = 2 + 2 = 4`.

## Constant space

`dp[i]` only reads `dp[i-1]` and `dp[i-2]`. Keep those two numbers in variables `prev1` and `prev2`, compute `cur` from them, then shift: `prev2 = prev1; prev1 = cur`. The answer is `prev1` after the last digit. This is the same recurrence as the Fibonacci numbers, with zeros and large pairs switching terms off.

## Complexity

- **Time:** O(n). One pass, constant work per digit.
- **Space:** O(n) for the table, or O(1) with the two rolling variables.

## Pitfalls

- **Zeros are the whole difficulty.** A `0` can never be a letter by itself, and a pair starting with `0` (`"05"`) is not a letter either. Checking only `two ≤ 26` wrongly accepts `"05"` as a letter; you need `two ≥ 10` too.
- **`"30"`, `"40"`, … kill everything.** The 0 can't stand alone and can't pair with a digit above 2, so every `dp` value from that point on is 0.
- **Seed `dp[0] = 1`, not 0.** With 0 nothing ever gets counted, because every count is ultimately built on the empty prefix.
- **A leading zero means the answer is 0.** `"08"` has no decoding: `0` alone fails and `08` has a leading zero. The recurrence handles this without a special case.
