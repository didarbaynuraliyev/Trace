## Intuition

A letter in the shortened form pins one letter of the word. A number pins nothing: it only says how many letters to skip. So there is no reason to look at the skipped letters, or to write them out. Keep one pointer in each string, compare where there is a letter, and jump where there is a number.

## Two pointers

Let `s` walk `shortened` and `w` walk `word`.

1. **Letter.** If `w` has already reached the end of the word, or `word[w]` differs, return `false`. Otherwise advance both pointers.
2. **Digit.** A `0` here starts a number with a leading zero, so return `false`. Otherwise read every following digit into `run = run * 10 + digit`. Then `w += run`.
3. **End.** Return `w == word.length()`: the shortened form must end exactly where the word ends.

For `s10s` and `strawberries`: `s` matches, the digits `1` and `0` give `run = 10`, `w` jumps from 1 to 11, the second `s` matches `word[11]`, and `w = 12` is the length of the word.

**Huge numbers.** While reading digits, compare `run` with the letters left, `word.length() - w`, after every digit. As soon as it is bigger, the run can't fit, and more digits only make it bigger, so return `false` at once. Because `run` never exceeds the word length by the time the next digit arrives, it never goes above about 2·10⁶ and can't overflow, however many digits follow.

## Complexity

- **Time:** O(m), where m is the length of `shortened`. Each character of it is read once, and `w` jumps over skipped letters without reading them.
- **Space:** O(1). Three integers.

## Pitfalls

- **Don't parse the whole number.** `Integer.parseInt` throws on 11 digits and a `long` overflows past 19. Stop as soon as the run is longer than what's left of the word.
- **Leading zeros.** `a03e` describes nothing, even though `a3e` describes `apple`. Check the first digit of every number, not just the value.
- **Both must end together.** `h3` for `hello` never mismatches, but leaves a letter uncovered. Returning `true` when the loop ends without a mismatch is wrong.
- **Read all the digits first.** `11` for an 11-letter word is one run of 11. Jumping after each digit would read it as 1 and 1.
