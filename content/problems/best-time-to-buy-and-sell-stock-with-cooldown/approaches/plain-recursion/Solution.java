class Solution {
    public int maxProfit(int[] prices) {
        return best(prices, 0, 0);
    }

    private int best(int[] prices, int day, int holding) {
        if (day >= prices.length) {
            return 0;
        }
        int wait = best(prices, day + 1, holding);
        int act = holding == 1
                ? prices[day] + best(prices, day + 2, 0)
                : best(prices, day + 1, 1) - prices[day];
        return Math.max(wait, act);
    }
}
