class Solution {
    public int climbStairs(int n) {
        int twoBelow = 1;
        int oneBelow = 1;
        for (int step = 2; step <= n; step++) {
            int current = oneBelow + twoBelow;
            twoBelow = oneBelow;
            oneBelow = current;
        }
        return oneBelow;
    }
}
