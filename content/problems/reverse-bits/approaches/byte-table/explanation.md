## How it works

1. When the class loads, the static block fills `REVERSED[b]` for every byte value `b` from 0 to 255. Each entry reuses a smaller one: `b >> 1` drops the lowest bit of `b`, and its reversal is already in the table. Shifting that reversal right by one makes room at the top, and `(b & 1) << 7` puts the dropped bit there.
2. Each call cuts `n` into its four bytes with `& 0xFF` and `>>>`.
3. Reversing 32 bits is the same as reversing each byte and also reversing the order of the bytes. So byte 0 goes to the top (`<< 24`), byte 1 to `<< 16`, byte 2 to `<< 8`, and byte 3 to the bottom.
4. `|` joins the four pieces.

## Complexity

- **Time:** O(1) per call: 4 lookups, 6 shifts, 3 masks and 3 ORs. Building the table takes 256 steps, once per program run.
- **Space:** O(1): a fixed table of 256 `int`s, about 1 KB.

## Compared with the best approach

This ties with the shift loop in big-O, and per call it does less: 4 lookups instead of 32 rounds. That's why it answers the follow-up: if the function runs millions of times, the 256-step build is paid once and every call is cheaper. For a single call, though, it spends 256 steps building the table to save fewer than 32, and it adds a second piece of code (the static block) that has to be right. The shift loop needs nothing prepared in advance, so it stays the default answer. Another follow-up answer needs no table at all: swap the 16-bit halves, then the bytes, nibbles, pairs and single bits with masks, 5 steps in all.
