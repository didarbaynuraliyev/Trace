## Intuition

Look at how a decoding of the first `i` digits ends. Its last letter is either the single digit `s[i-1]` or the pair `s[i-2..i)`. Nothing else is possible, because letter codes have one or two digits. So the decodings of a prefix split cleanly into two groups:

- the ones ending in a one-digit letter: any decoding of the first `i - 1` digits, followed by `s[i-1]` (allowed only if that digit isn't `0`);
- the ones ending in a two-digit letter: any decoding of the first `i - 2` digits, followed by the pair (allowed only if the pair is between `10` and `26`).

The count for a prefix is the sum of two counts for shorter prefixes. That's a recurrence, and the only question is how to evaluate it without recounting anything.

## Bottom-up with two variables

Fill in the counts from left to right. Let `dp[i]` be the number of decodings of the first `i` digits.

1. `dp[0] = 1`: the empty prefix has one decoding, the empty message. This is what makes "a whole prefix is a single letter" count as 1.
2. For `i = 1 … n`:
   - if `s[i-1] != '0'`, add `dp[i-1]`;
   - if `i ≥ 2` and `10 ≤ s[i-2..i) ≤ 26`, add `dp[i-2]`.
3. Return `dp[n]`.

For `"2326"` the counts are `1, 1, 2, 2, 4`. At `i = 2` both the single `3` and the pair `23` work, so `dp[2] = dp[1] + dp[0] = 2`. At `i = 3` the pair `32` is too large, so `dp[3] = dp[2] = 2`. At `i = 4` both `6` and `26` work: `dp[4] = 2 + 2 = 4`.

`dp[i]` only ever reads `dp[i-1]` and `dp[i-2]`, so nothing older needs to be stored. Keep those two counts in `oneBack` and `twoBack`, build `current` from them, then slide one digit: `twoBack = oneBack`, then `oneBack = current`. Start with `oneBack = 1`, which is `dp[0]`. `twoBack` isn't read until `i = 2`, and by then the first slide has set it to `dp[0]`. After the last digit, `oneBack` is `dp[n]`. This is the Fibonacci recurrence, with zeros and large pairs switching terms off.

## Complexity

- **Time:** O(n). One pass, constant work per digit.
- **Space:** O(1). Two counts, whatever the length of `s`.

## Pitfalls

- **Zeros are the whole difficulty.** A `0` can never be a letter by itself, and a pair starting with `0` (`"05"`) is not a letter either. Checking only `two ≤ 26` wrongly accepts `"05"`; you need `two ≥ 10` too. The same rule makes `"08"` come out as 0 without a special case.
- **`"30"`, `"40"`, … kill everything.** The 0 can't stand alone and can't pair with a digit above 2, so `current` is 0 there, and every count after it is 0 too.
- **Start `oneBack` at 1, not 0.** It stands for `dp[0]`, and every count is ultimately built on the empty prefix. With 0 nothing ever gets counted.
- **Slide in the right order.** Set `twoBack = oneBack` before overwriting `oneBack`, or both end up holding the same count.
