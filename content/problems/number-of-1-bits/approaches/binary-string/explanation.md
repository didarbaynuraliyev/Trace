## How it works

1. `Integer.toBinaryString(n)` turns `n` into a String of `'0'` and `'1'` characters, highest bit first, without leading zeros: 44 becomes `"101100"`.
2. Walk the String with `i` and add 1 to `count` for every `'1'`.
3. Return `count`.

## Complexity

- **Time:** O(log n). Building the String takes one step per binary digit, and the scan takes another. Here that's at most 31 digits each.
- **Space:** O(log n) for the String, up to 31 characters for the allowed inputs.

## Compared with the best approach

For a 32-bit `int` every approach here is O(1), so in big-O this is a tie. It loses on work: it allocates a new String, then visits every digit, the 0s included, while `n & (n − 1)` never leaves the `int` and loops once per 1-bit (1 pass for 128 instead of 8 characters). It's fine in a quick script or for checking your answer. In an interview the library call hides the bit work you're being asked about, just like `Integer.bitCount`.
