A **word ladder** from `beginWord` to `endWord` is a sequence of words that starts with `beginWord` and ends with `endWord`, where:

- every two neighbouring words in the sequence differ in exactly one letter, and
- every word after the first one appears in `wordList`. (`beginWord` itself doesn't need to be in the list.)

Return the number of words in the **shortest** ladder, counting both ends. If no ladder exists, return `0`.

### Constraints

- `1 ≤ beginWord.length ≤ 10`
- `endWord` and every word in `wordList` have the same length as `beginWord`.
- `1 ≤ wordList.length ≤ 5·10⁴`
- All words consist of lowercase English letters.
- `beginWord ≠ endWord`
- The words in `wordList` are distinct.
