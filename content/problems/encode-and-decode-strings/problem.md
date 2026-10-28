You need to send a list of strings through a channel that only carries **one** string. Implement two methods:

- `encode(strs)` turns the list into a single string.
- `decode(encoded)` takes that string and rebuilds the original list exactly: same strings, same order, same count.

The judge calls `encode` and `decode` on two **separate** `Solution` objects and checks that `decode(encode(strs))` equals `strs`. Everything the decoder needs must therefore travel inside the encoded string; fields shared between the two calls won't help.

The strings can contain any printable ASCII character, so you can't count on a "safe" separator that never appears in the data.

### Constraints

- `0 ≤ strs.length ≤ 200`
- `0 ≤ strs[i].length ≤ 200`
- `strs[i]` consists of printable ASCII characters, including `#`, digits and spaces.

### Follow-up

Can you make both methods run in time linear in the total number of characters?
