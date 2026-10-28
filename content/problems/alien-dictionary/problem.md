An alien language uses the lowercase English letters, but in an unknown order. You are given `words`, a list of words from its dictionary, and the list is **sorted** by the alien alphabet: each word comes no later than the next one, comparing letter by letter as usual, with a word coming before any longer word that starts with it.

Return a string containing every distinct letter that appears in `words` exactly once, ordered so that `words` is sorted under that order. If no order can make the list sorted, return `""`.

When several orders fit, any one of them is accepted.

### Constraints

- `1 ≤ words.length ≤ 100`
- `1 ≤ words[i].length ≤ 100`
- `words[i]` consists of lowercase English letters.
