class Solution {
    public int rob(int[] nums) {
        return best(nums, 0, false);
    }

    private int best(int[] nums, int i, boolean tookFirst) {
        if (i >= nums.length) {
            return 0;
        }
        if (i == nums.length - 1 && tookFirst) {
            return 0;
        }
        int skip = best(nums, i + 1, tookFirst);
        int rob = nums[i] + best(nums, i + 2, tookFirst || i == 0);
        return Math.max(skip, rob);
    }
}
