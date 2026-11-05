class Solution {
    private static final int[] REVERSED = new int[256];

    static {
        for (int b = 0; b < 256; b++) {
            REVERSED[b] = (REVERSED[b >> 1] >> 1) | ((b & 1) << 7);
        }
    }

    public int reverseBits(int n) {
        return (REVERSED[n & 0xFF] << 24)
                | (REVERSED[(n >>> 8) & 0xFF] << 16)
                | (REVERSED[(n >>> 16) & 0xFF] << 8)
                | REVERSED[n >>> 24];
    }
}
