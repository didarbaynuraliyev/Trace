class Solution {
    public int findKthLargest(int[] nums, int k) {
        boolean[] used = new boolean[nums.length];
        int answer = 0;
        for (int round = 0; round < k; round++) {
            int bestIdx = -1;
            for (int i = 0; i < nums.length; i++) {
                if (!used[i] && (bestIdx == -1 || nums[i] > nums[bestIdx])) {
                    bestIdx = i;
                }
            }
            used[bestIdx] = true;
            answer = nums[bestIdx];
        }
        return answer;
    }
}
