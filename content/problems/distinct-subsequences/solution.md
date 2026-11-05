## Intuition

Focus on one letter of `s` at a time. A way of spelling `t` either **skips** that letter or **uses** it to stand for one letter of `t`. The two groups don't overlap, so their counts add up. Using the letter is only possible when it equals the letter of `t` it would stand for.

Over prefixes: let `ways[i][j]` be the number of ways the first `i` letters of `s` spell the first `j` letters of `t`. Then `ways[i][0] = 1` (the empty prefix is spelled by picking nothing), and

- `ways[i][j] = ways[i-1][j]` (skip `s[i-1]`),
- plus `ways[i-1][j-1]` when `s[i-1] == t[j-1]` (use it as the last letter).

Row `i` reads only row `i - 1`, so the rows never need to exist side by side.

## One rolling row, filled right to left

```java
int[] ways = new int[n + 1];
ways[0] = 1;
for (int i = 0; i < s.length(); i++) {
    for (int j = n; j >= 1; j--) {
        if (s.charAt(i) == t.charAt(j - 1)) {
            ways[j] += ways[j - 1];
        }
    }
}
return ways[n];
```

1. `ways[0] = 1` and the rest 0: before any letter of `s` is read, only the empty prefix of `t` can be spelled.
2. For each letter of `s`, go `j` from `n` down to 1. If the letter equals `t[j-1]`, add `ways[j-1]` to `ways[j]`. A mismatch changes nothing: the only option is to skip the letter.
3. Before the update, `ways[j]` still holds the previous row's count (skip). Going right to left, `ways[j-1]` hasn't been touched in this pass yet, so it is the previous row's count too (use).
4. Return `ways[n]`.

With `s = "banana"` and `t = "ban"` the row goes:

```
start  1 0 0 0
b      1 1 0 0
a      1 1 1 0
n      1 1 1 1
a      1 1 2 1
n      1 1 2 3
a      1 1 3 3
```

The second `a` is the first letter where both choices count: skipping it keeps the 1 way to spell `"ba"` with the first `a`, and using it adds the 1 way to spell `"b"` before it. The answer is 3.

## Complexity

- **Time:** O(m · n). Every letter of `s` updates the row once.
- **Space:** O(n). One row of `n + 1` counts instead of the whole table.

## Pitfalls

- **Base value.** `ways[0]` must be 1. Leaving it at 0 makes every count 0.
- **Row direction.** Updating left to right reads a `ways[j-1]` that already includes the current letter, so one letter of `s` could stand for two letters of `t`.
- **Intermediate counts can be huge** even when the final answer is small. For example, many ways to spell the first half of `t` may all die later. Java `int` arithmetic wraps around, and because the final answer fits, the wrapped result is still exact. Floating point is not: never use `double` here.
- **Upper and lower case differ.** `'A'` and `'a'` are different letters.
