class Solution:
    def subarray_sum(self, nums: list[int], k: int) -> int:
        prefix_count = {0: 1}
        prefix = 0
        count = 0
        for num in nums:
            prefix += num
            count += prefix_count.get(prefix - k, 0)
            prefix_count[prefix] = prefix_count.get(prefix, 0) + 1
        return count
