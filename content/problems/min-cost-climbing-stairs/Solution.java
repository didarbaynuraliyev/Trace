class Solution {
    public int minCostClimbingStairs(int[] cost) {
        int twoBelow = 0;
        int oneBelow = 0;
        for (int step = 2; step <= cost.length; step++) {
            int current = Math.min(oneBelow + cost[step - 1], twoBelow + cost[step - 2]);
            twoBelow = oneBelow;
            oneBelow = current;
        }
        return oneBelow;
    }
}
