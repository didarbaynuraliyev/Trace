The array `nums` holds `n + 1` integers, and every one of them lies between `1` and `n` inclusive. With more slots than possible values, at least one value has to repeat. Here exactly one value repeats, possibly more than twice. Return that value.

Two rules make this harder than it looks:

- Do not change `nums` (no sorting it, no marking entries).
- Use only O(1) extra memory (no hash set, no counting array).

### Constraints

- `1 ≤ n ≤ 3·10⁵`
- `nums.length == n + 1`
- `1 ≤ nums[i] ≤ n`
- Exactly one value appears two or more times; every other value appears at most once.

### Follow-up

Can you explain why a repeated value must exist, and find it in O(n) time?
