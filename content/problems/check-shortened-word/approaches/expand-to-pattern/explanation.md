## How it works

1. Build `pattern` from `shortened`: a letter is copied, and a number `k` becomes `k` copies of the wildcard `?`. A number that starts with `0` returns `false`.
2. To survive numbers with dozens of digits, `run` is capped at `word.length() + 1` while it is read: any run that long can never fit anyway.
3. Compare: the pattern must have the same length as the word, and every non-wildcard character must equal the word's letter at that position.

For `s10s` the pattern is `s??????????s`, twelve characters, and it matches `strawberries`.

## Complexity

- **Time:** O(m · n). Writing the runs out costs their total length, and each of up to m/2 numbers can stand for up to n + 1 wildcards.
- **Space:** O(m · n) for the pattern. A 2·10⁵-character shortened form made of runs like `9999…9` separated by letters asks for about 6.5·10³ runs of 2·10⁵ + 1 wildcards: more than 10⁹ characters, past the judge's 1 GB.

## Compared with the best approach

It turns the problem into a plain position-by-position comparison, which is easy to get right. But the pattern's length is the sum of the numbers, not the length of either input, and it is built in full before anything is compared. Checking the length after every run would rescue it, but then the pattern adds nothing: two pointers check the same rules while reading each character once, with O(1) memory.
