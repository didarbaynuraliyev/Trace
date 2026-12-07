public class Solution {
    public int[] TopKFrequent(int[] nums, int k) {
        var count = new Dictionary<int, int>();
        foreach (int num in nums) {
            count[num] = count.GetValueOrDefault(num) + 1;
        }
        var heap = new PriorityQueue<int, int>();
        foreach ((int num, int times) in count) {
            heap.Enqueue(num, times);
            if (heap.Count > k) {
                heap.Dequeue();
            }
        }
        int[] result = new int[k];
        for (int i = k - 1; i >= 0; i--) {
            result[i] = heap.Dequeue();
        }
        return result;
    }
}
