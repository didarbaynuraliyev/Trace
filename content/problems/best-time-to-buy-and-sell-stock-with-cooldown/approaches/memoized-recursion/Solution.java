class Solution {
    public int maxProfit(int[] prices) {
        int[][] memo = new int[prices.length][2];
        for (int[] row : memo) {
            Arrays.fill(row, -1);
        }
        return best(prices, 0, 0, memo);
    }

    private int best(int[] prices, int day, int holding, int[][] memo) {
        if (day >= prices.length) {
            return 0;
        }
        if (memo[day][holding] == -1) {
            int wait = best(prices, day + 1, holding, memo);
            int act = holding == 1
                    ? prices[day] + best(prices, day + 2, 0, memo)
                    : best(prices, day + 1, 1, memo) - prices[day];
            memo[day][holding] = Math.max(wait, act);
        }
        return memo[day][holding];
    }
}
