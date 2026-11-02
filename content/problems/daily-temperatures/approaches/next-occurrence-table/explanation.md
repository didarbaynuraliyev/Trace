## How it works

1. Make a table `next` with one slot per temperature, all set to "never" (`Integer.MAX_VALUE`).
2. Walk the days from last to first. For each day, look at every slot warmer than today, from `temperatures[day] + 1` up to `100`, and take the smallest day found. That's the first warmer day.
3. Set `answer[day]` to the distance, or leave it `0` if every warmer slot is still "never".
4. Write `next[temperatures[day]] = day`, because for the earlier days this is now the nearest day at that temperature.

## Complexity

- **Time:** O(n · W), where W = 71 is the number of possible temperatures (30 to 100). That's at most 70 slot checks per day, about 2·10⁷ at `n = 3·10⁵`.
- **Space:** O(W) extra for the table: 101 ints, however long the input is.

## Compared with the best approach

It's accepted, and it even uses less memory than the stack, which can hold up to n days. But it's linear only because the temperatures sit in a tiny range. Each day pays for all 70 warmer slots, even the empty ones, so it does up to 70 times more work than the stack. With values up to 10⁹ the table couldn't exist, while the stack never looks at the range at all. It's a fine choice when values come from a small fixed set and memory is tight.
