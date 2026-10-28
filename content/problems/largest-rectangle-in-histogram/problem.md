A histogram is drawn from the array `heights`: bar `i` is `heights[i]` units tall and exactly 1 unit wide, and the bars stand side by side with no gaps.

Return the **area of the largest axis-aligned rectangle** that fits completely inside the histogram. The rectangle may span several neighbouring bars, but it can be no taller than the shortest bar it covers.

### Constraints

- `1 ≤ heights.length ≤ 2·10⁵`
- `0 ≤ heights[i] ≤ 10⁴`

### Follow-up

Trying every pair of left and right edges takes O(n²). Can you find the answer in one pass?
