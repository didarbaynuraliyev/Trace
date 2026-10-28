## Intuition

The decoder has to know where each string ends. A separator character can't do that safely, because any character may appear inside the data. Instead, write each string's **length** in front of it. A length is made only of digits, so we end it with one marker character, `#`. The decoder reads the number, then copies exactly that many characters **without inspecting them**, so whatever they contain can't confuse it.

## Brute force: join with a separator, O(L) but wrong

`String.join(",", strs)` plus `split(",")` is linear, but it breaks on `["a,b"]`, and `split` also drops trailing empty strings. Escaping the separator (for example `,` → `\,` and `\` → `\\`) fixes correctness but makes decoding a careful character-by-character state machine. The length prefix is just as fast and much simpler.

## Length prefix: O(L)

**encode:** for every string `w`, append `w.length()`, then `#`, then `w`.
`["cat", "a#b", "12"]` → `"3#cat3#a#b2#12"`.

**decode:** start with `i = 0`, and while `i` is inside the string:

1. `hash` = the first `#` at or after `i`. Everything in `[i, hash)` is digits, the length.
2. `start = hash + 1`; the string is `encoded.substring(start, start + length)`.
3. Jump: `i = start + length`.

In the example, after `"cat"` the decoder is at `3#a#b…`. It reads `3`, takes `a#b`, and lands exactly on `2#12`. The `#` inside `a#b` is never searched for.

## Complexity

- **Time:** O(L) for both methods, where `L` is the total length of all strings. Each character is copied once, and each `indexOf` only scans the few digits of a length.
- **Space:** O(L) for the encoded string and the decoded list.

## Pitfalls

- **Lengths can have several digits.** Read up to the `#` instead of assuming a one-digit length, or `"abcdefghijkl"` (12 characters) breaks.
- **Search for `#` starting at `i`, not at 0,** and never inside a string's body. That's what makes `#` in the data harmless.
- **Empty strings encode as `"0#"`.** Make sure a length of 0 still adds `""` and moves `i` forward by 2.
- **Build with a `StringBuilder`.** Repeated `+=` on a `String` copies everything each time and turns encoding into O(L²).
