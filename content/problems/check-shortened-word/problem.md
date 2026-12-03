A **shortened form** of a word keeps some of its letters and replaces each run of letters in between by the length of that run, written in decimal. For example, `p4l` is a shortened form of `parcel`: `p`, then four letters (`arce`), then `l`.

You are given a `word` and a string `shortened`. Return `true` if `shortened` describes `word`, and `false` otherwise. The rules:

- Digits that stand next to each other form one number. `12` means a run of twelve letters, never a run of one followed by a run of two.
- A number is never `0` and never starts with `0`. A shortened form that breaks this rule describes no word.
- Every letter in `shortened` must equal the letter of `word` at the same position.
- The shortened form must cover the word exactly: the runs may not reach past its end, and no letters may be left over.

A number in `shortened` can have any number of digits, so it may be far too large for an `int` or a `long`. Such a run is longer than the word and can never fit, so the answer is then `false`.

### Constraints

- `1 ≤ word.length ≤ 2·10⁵`
- `1 ≤ shortened.length ≤ 2·10⁵`
- `word` contains only lowercase English letters.
- `shortened` contains only lowercase English letters and digits.
