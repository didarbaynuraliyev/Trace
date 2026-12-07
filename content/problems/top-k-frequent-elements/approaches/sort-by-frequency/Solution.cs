public class Solution {
    public int[] TopKFrequent(int[] nums, int k) {
        var count = new Dictionary<int, int>();
        foreach (int num in nums) {
            count[num] = count.GetValueOrDefault(num) + 1;
        }
        List<int> distinct = count.Keys.ToList();
        distinct.Sort((a, b) => count[b].CompareTo(count[a]));
        int[] result = new int[k];
        for (int i = 0; i < k; i++) {
            result[i] = distinct[i];
        }
        return result;
    }
}
