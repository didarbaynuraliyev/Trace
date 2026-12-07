from collections import Counter


class Solution:
    def top_k_frequent(self, nums: list[int], k: int) -> list[int]:
        count = Counter(nums)
        distinct = sorted(count, key=lambda num: count[num], reverse=True)
        return distinct[:k]
