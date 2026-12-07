class Solution:
    def longest_consecutive(self, nums: list[int]) -> int:
        if not nums:
            return 0
        nums.sort()
        longest = length = 1
        for i in range(1, len(nums)):
            if nums[i] == nums[i - 1]:
                continue
            if nums[i] == nums[i - 1] + 1:
                length += 1
            else:
                length = 1
            longest = max(longest, length)
        return longest
