You are given a string `s` and a list of words `wordDict`. Decide whether `s` can be cut into consecutive pieces so that **every piece is a word from `wordDict`**.

Each word may be used any number of times, or not at all. Return `true` if such a cut exists and `false` otherwise.

### Constraints

- `1 ≤ s.length ≤ 300`
- `1 ≤ wordDict.length ≤ 1000`
- `1 ≤ wordDict[i].length ≤ 20`
- `s` and every word consist of lowercase English letters.
- The words in `wordDict` are distinct.

### Follow-up

Trying every cut recursively can take exponential time on strings like `"aaa…ab"`. Can you answer in time polynomial in `s.length`?
