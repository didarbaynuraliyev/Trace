An array of **distinct** integers was sorted in increasing order and then **rotated**: some number of elements were taken off the end and moved, in order, to the front. Rotating `[10, 20, 30, 40, 50]` by two positions gives `[40, 50, 10, 20, 30]`. The rotation may also be zero, leaving the array fully sorted.

You are given the rotated array `nums`. Return its **smallest** value.

Your algorithm must run in **O(log n)** time.

### Constraints

- `1 ≤ nums.length ≤ 10⁵`
- `-10⁹ ≤ nums[i] ≤ 10⁹`
- All values in `nums` are distinct.
- `nums` is a sorted array rotated by between `0` and `nums.length - 1` positions.
