class Solution {
    public int climbStairs(int n) {
        return ways(n);
    }

    private int ways(int i) {
        if (i <= 1) {
            return 1;
        }
        return ways(i - 1) + ways(i - 2);
    }
}
