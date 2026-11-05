class Solution {
    public int jump(int[] nums) {
        int n = nums.length;
        int[] jumps = new int[n];
        boolean[] seen = new boolean[n];
        Deque<Integer> queue = new ArrayDeque<>();
        queue.add(0);
        seen[0] = true;
        while (!queue.isEmpty()) {
            int i = queue.poll();
            if (i == n - 1) {
                return jumps[i];
            }
            for (int j = i + 1; j <= Math.min(n - 1, i + nums[i]); j++) {
                if (!seen[j]) {
                    seen[j] = true;
                    jumps[j] = jumps[i] + 1;
                    queue.add(j);
                }
            }
        }
        return -1;
    }
}
