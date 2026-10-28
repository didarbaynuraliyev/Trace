An array of **distinct** integers was sorted in increasing order and then **rotated** at an unknown point: a block of elements from the end was moved, in order, to the front. The rotation may be zero.

Given the rotated array `nums` and an integer `target`, return the index of `target` in `nums`, or `-1` if it is not there.

Your algorithm must run in **O(log n)** time.

### Constraints

- `1 ≤ nums.length ≤ 10⁵`
- `-10⁹ ≤ nums[i], target ≤ 10⁹`
- All values in `nums` are distinct.
- `nums` is a sorted array rotated by between `0` and `nums.length - 1` positions.
