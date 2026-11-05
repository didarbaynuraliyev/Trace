class Solution {
    public int getSum(int a, int b) {
        int sum = 0;
        int carry = 0;
        for (int mask = 1; mask != 0; mask <<= 1) {
            int x = (a & mask) != 0 ? 1 : 0;
            int y = (b & mask) != 0 ? 1 : 0;
            int bit = x ^ y ^ carry;
            carry = (x & y) | (carry & (x ^ y));
            if (bit == 1) {
                sum |= mask;
            }
        }
        return sum;
    }
}
