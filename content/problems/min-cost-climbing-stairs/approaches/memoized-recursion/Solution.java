class Solution {
    public int minCostClimbingStairs(int[] cost) {
        int[] memo = new int[cost.length + 1];
        Arrays.fill(memo, -1);
        return reach(cost, cost.length, memo);
    }

    private int reach(int[] cost, int i, int[] memo) {
        if (i <= 1) {
            return 0;
        }
        if (memo[i] != -1) {
            return memo[i];
        }
        memo[i] = Math.min(reach(cost, i - 1, memo) + cost[i - 1], reach(cost, i - 2, memo) + cost[i - 2]);
        return memo[i];
    }
}
