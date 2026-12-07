import heapq
from collections import Counter


class Solution:
    def top_k_frequent(self, nums: list[int], k: int) -> list[int]:
        count = Counter(nums)
        heap = []
        for num, times in count.items():
            heapq.heappush(heap, (times, num))
            if len(heap) > k:
                heapq.heappop(heap)
        return [num for _, num in heap]
