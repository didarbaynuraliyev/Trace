Decide whether the string `s` is a **palindrome** once it has been cleaned up: throw away every character that is not a letter or a digit, and treat uppercase and lowercase versions of a letter as the same character. Return `true` if the cleaned text reads the same from left to right as from right to left, and `false` otherwise.

If nothing is left after cleaning, the answer is `true`: an empty string is a palindrome.

### Constraints

- `1 ≤ s.length ≤ 2·10⁵`
- `s` consists only of printable ASCII characters.

### Follow-up

Building a cleaned copy and reversing it is easy but uses O(n) extra memory. Can you decide it with O(1) extra space?
