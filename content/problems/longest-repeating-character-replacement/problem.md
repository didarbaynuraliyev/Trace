You are given a string `s` made of uppercase English letters and an integer `k`. You may choose **at most `k` positions** in `s` and overwrite the letter at each of them with any uppercase letter you like.

After your changes, look for the longest substring in which every letter is the same. Return the largest length you can get.

### Constraints

- `1 ≤ s.length ≤ 2·10⁵`
- `s` consists only of the letters `A` to `Z`.
- `0 ≤ k ≤ s.length`

### Follow-up

Checking every substring is O(n²). Can you find the answer in a single left-to-right pass?
