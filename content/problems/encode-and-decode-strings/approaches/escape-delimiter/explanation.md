## How it works

**encode:** in every string, replace each `#` with `##`, then end the string with the marker `#|`.
`["cat", "a#b", ""]` → `"cat#|a##b#|#|"`.

**decode:** read from the left, one character at a time, building the current word.

1. A character other than `#` is data. Append it.
2. A `#` is never alone in the data, so look at the next character. If it's another `#`, the pair stands for one `#` of data. Append `#` and skip both.
3. Anything else after a `#` means the end marker. The word is complete: add it to the list, start an empty word, and skip both characters.

Reading strictly from the left is what makes this safe. The string `"a#|"` encodes as `"a##|#|"`. The `#|` at index 2 is not an end marker, because its `#` was already paired with the one before it.

An empty string encodes as just `#|`, so it still produces one word. An empty list encodes as `""`, which decodes to no words.

Why not simply join with a separator? `String.join("#", strs)` breaks as soon as a string contains the separator: `["a#b"]` and `["a", "b"]` both become `"a#b"`. Decoding it with `split("#")` also drops trailing empty strings. Escaping is what makes the separator safe.

## Complexity

- **Time:** O(L) for both methods, where `L` is the total length of all strings. Each character is written at most twice and read once.
- **Space:** O(L) for the encoded string and the decoded list. Each string adds 2 marker characters, and each `#` adds one more.

## Compared with the best approach

It's correct and linear, so it's accepted. But both sides must touch every character: encode rewrites each `#`, and decode inspects every character and needs a look-ahead at each `#`. The format is also easy to get subtly wrong: a one-character separator, a forgotten escape, or decoding from the wrong position all break on inputs like `"#"` or `"a#|"`. The length prefix tells decode exactly how many characters to copy, so it jumps straight to the next string without looking at the data. Escaping is still the right tool when you can't know a string's length before writing it, for example in a stream.
