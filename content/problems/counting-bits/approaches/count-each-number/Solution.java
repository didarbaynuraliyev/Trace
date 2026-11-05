class Solution {
    public int[] countBits(int n) {
        int[] bits = new int[n + 1];
        for (int i = 1; i <= n; i++) {
            int x = i;
            while (x != 0) {
                bits[i] += x & 1;
                x >>= 1;
            }
        }
        return bits;
    }
}
