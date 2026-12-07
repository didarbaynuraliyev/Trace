from collections import Counter


class Solution:
    def top_k_frequent(self, nums: list[int], k: int) -> list[int]:
        count = Counter(nums)
        buckets = [[] for _ in range(len(nums) + 1)]
        for num, times in count.items():
            buckets[times].append(num)
        result = []
        for times in range(len(nums), 0, -1):
            for num in buckets[times]:
                result.append(num)
                if len(result) == k:
                    return result
        return result
