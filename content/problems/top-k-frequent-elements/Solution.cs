public class Solution {
    public int[] TopKFrequent(int[] nums, int k) {
        var count = new Dictionary<int, int>();
        foreach (int num in nums) {
            count[num] = count.GetValueOrDefault(num) + 1;
        }
        var buckets = new List<int>[nums.Length + 1];
        for (int f = 0; f <= nums.Length; f++) {
            buckets[f] = [];
        }
        foreach ((int num, int times) in count) {
            buckets[times].Add(num);
        }
        int[] result = new int[k];
        int filled = 0;
        for (int f = nums.Length; f > 0 && filled < k; f--) {
            foreach (int num in buckets[f]) {
                if (filled < k) {
                    result[filled++] = num;
                }
            }
        }
        return result;
    }
}
