class Solution {
    public int[] twoSum(int[] nums, int target) {
        Integer[] order = new Integer[nums.length];
        for (int i = 0; i < nums.length; i++) {
            order[i] = i;
        }
        Arrays.sort(order, (a, b) -> Integer.compare(nums[a], nums[b]));
        int lo = 0;
        int hi = nums.length - 1;
        while (lo < hi) {
            int sum = nums[order[lo]] + nums[order[hi]];
            if (sum == target) {
                return new int[] {order[lo], order[hi]};
            }
            if (sum < target) {
                lo++;
            } else {
                hi--;
            }
        }
        return new int[0];
    }
}
