class Solution {
    public int[] maxSlidingWindow(int[] nums, int k) {
        int[] result = new int[nums.length - k + 1];
        for (int left = 0; left <= nums.length - k; left++) {
            int max = nums[left];
            for (int i = left + 1; i < left + k; i++) {
                max = Math.max(max, nums[i]);
            }
            result[left] = max;
        }
        return result;
    }
}
