The array `height` describes a row of thin vertical walls: wall `i` stands at position `i` and is `height[i]` units tall. Choose any two walls. Together with the flat ground they form a container, and the water it can hold is the distance between the two walls multiplied by the height of the **shorter** one (anything higher would spill over).

Return the largest amount of water a single pair of walls can hold. The walls standing between the chosen pair are ignored: they are thin enough not to block or displace any water.

### Constraints

- `2 ≤ height.length ≤ 2·10⁵`
- `0 ≤ height[i] ≤ 10⁴`

### Follow-up

Trying every pair takes O(n²). Can you find the best container in a single pass?
