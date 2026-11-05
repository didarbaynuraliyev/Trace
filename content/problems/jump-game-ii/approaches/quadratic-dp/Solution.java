class Solution {
    public int jump(int[] nums) {
        int n = nums.length;
        int[] fewest = new int[n];
        for (int j = 1; j < n; j++) {
            fewest[j] = Integer.MAX_VALUE;
            for (int i = 0; i < j; i++) {
                if (i + nums[i] >= j) {
                    fewest[j] = Math.min(fewest[j], fewest[i] + 1);
                }
            }
        }
        return fewest[n - 1];
    }
}
