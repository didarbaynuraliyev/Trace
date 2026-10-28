class Solution {
    public int maxProfit(int[] prices) {
        int n = prices.length;
        int[] hold = new int[n];
        int[] sold = new int[n];
        int[] rest = new int[n];
        hold[0] = -prices[0];
        sold[0] = Integer.MIN_VALUE;
        for (int day = 1; day < n; day++) {
            hold[day] = Math.max(hold[day - 1], rest[day - 1] - prices[day]);
            sold[day] = hold[day - 1] + prices[day];
            rest[day] = Math.max(rest[day - 1], sold[day - 1]);
        }
        return Math.max(sold[n - 1], rest[n - 1]);
    }
}
