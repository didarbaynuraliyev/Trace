public class Solution {
    public int[] TwoSum(int[] nums, int target) {
        int[] order = new int[nums.Length];
        for (int i = 0; i < nums.Length; i++) {
            order[i] = i;
        }
        Array.Sort(order, (a, b) => nums[a].CompareTo(nums[b]));
        int lo = 0;
        int hi = nums.Length - 1;
        while (lo < hi) {
            int sum = nums[order[lo]] + nums[order[hi]];
            if (sum == target) {
                return [order[lo], order[hi]];
            }
            if (sum < target) {
                lo++;
            } else {
                hi--;
            }
        }
        return [];
    }
}
