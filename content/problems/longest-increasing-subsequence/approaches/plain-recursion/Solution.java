class Solution {
    public int lengthOfLIS(int[] nums) {
        return best(nums, 0, -1);
    }

    private int best(int[] nums, int i, int prev) {
        if (i == nums.length) {
            return 0;
        }
        int skip = best(nums, i + 1, prev);
        if (prev == -1 || nums[prev] < nums[i]) {
            return Math.max(skip, 1 + best(nums, i + 1, i));
        }
        return skip;
    }
}
