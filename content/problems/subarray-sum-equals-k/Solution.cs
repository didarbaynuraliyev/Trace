public class Solution {
    public int SubarraySum(int[] nums, int k) {
        var prefixCount = new Dictionary<int, int> { [0] = 1 };
        int prefix = 0;
        int count = 0;
        foreach (int num in nums) {
            prefix += num;
            count += prefixCount.GetValueOrDefault(prefix - k);
            prefixCount[prefix] = prefixCount.GetValueOrDefault(prefix) + 1;
        }
        return count;
    }
}
