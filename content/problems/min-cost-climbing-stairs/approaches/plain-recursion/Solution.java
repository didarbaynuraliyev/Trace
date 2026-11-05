class Solution {
    public int minCostClimbingStairs(int[] cost) {
        return reach(cost, cost.length);
    }

    private int reach(int[] cost, int i) {
        if (i <= 1) {
            return 0;
        }
        return Math.min(reach(cost, i - 1) + cost[i - 1], reach(cost, i - 2) + cost[i - 2]);
    }
}
