class Solution {
    public boolean canPartition(int[] nums) {
        int total = 0;
        for (int x : nums) {
            total += x;
        }
        if (total % 2 != 0) {
            return false;
        }
        java.math.BigInteger sums = java.math.BigInteger.ONE;
        for (int x : nums) {
            sums = sums.or(sums.shiftLeft(x));
        }
        return sums.testBit(total / 2);
    }
}
