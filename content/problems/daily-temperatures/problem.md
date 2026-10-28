The array `temperatures` holds one reading per day, in order. For every day, find out how many days you have to wait after it until a **strictly warmer** day comes.

Return an array `answer` of the same length, where `answer[i]` is the number of days from day `i` to the first later day with a higher temperature. If no later day is warmer, `answer[i]` is `0`.

### Constraints

- `1 ≤ temperatures.length ≤ 3·10⁵`
- `30 ≤ temperatures[i] ≤ 100`

### Follow-up

Scanning forward from every day is O(n²) when the weather keeps cooling. Can you find every answer in a single pass?
