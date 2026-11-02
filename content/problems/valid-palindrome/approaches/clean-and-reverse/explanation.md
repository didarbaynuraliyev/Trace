## How it works

1. Walk through `s` and append every letter or digit, lowercased, to a `StringBuilder`. Everything else is left out.
2. Turn the builder into the string `forward`.
3. Reverse the builder and turn it into a second string, `backward`.
4. Return whether `forward` equals `backward`.

For `"Was it a rat I saw?"`, both strings are `wasitaratisaw`, so the answer is `true`.

## Complexity

- **Time:** O(n). One pass to clean, one to reverse, one to compare.
- **Space:** O(n). The builder and the two strings each hold up to n characters.

## Compared with the best approach

It's the most direct translation of the statement, and it's accepted. But it pays for the copies: up to 2·10⁵ characters each, where two pointers need two integers. It also cleans the whole string before comparing anything, while two pointers stop at the first mismatched pair. It's a fine first answer when memory doesn't matter and readability does.
