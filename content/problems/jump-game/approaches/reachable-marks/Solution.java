class Solution {
    public boolean canJump(int[] nums) {
        int n = nums.length;
        boolean[] reachable = new boolean[n];
        reachable[0] = true;
        for (int i = 0; i < n; i++) {
            if (!reachable[i]) {
                continue;
            }
            for (int j = i + 1; j <= Math.min(n - 1, i + nums[i]); j++) {
                reachable[j] = true;
            }
        }
        return reachable[n - 1];
    }
}
