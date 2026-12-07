class Solution:
    def longest_consecutive(self, nums: list[int]) -> int:
        values = set(nums)
        longest = 0
        for num in values:
            if num - 1 in values:
                continue
            length = 1
            while num + length in values:
                length += 1
            longest = max(longest, length)
        return longest
