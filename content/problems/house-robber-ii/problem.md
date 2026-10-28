This time the houses are built **in a circle**: house `i` is next to house `i + 1`, and the last house is next to the first one. `nums[i]` is the money in house `i`, and robbing **two adjacent houses** on the same night sets off the alarm.

Return the largest total that can be taken without robbing two neighbouring houses. Remember that the first and the last house are neighbours too.

### Constraints

- `1 ≤ nums.length ≤ 100`
- `0 ≤ nums[i] ≤ 400`

### Follow-up

Can you reuse the straight-street solution and still finish in O(n) time with O(1) extra memory?
