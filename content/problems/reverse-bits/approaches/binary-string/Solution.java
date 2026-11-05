class Solution {
    public int reverseBits(int n) {
        String bits = Integer.toBinaryString(n);
        String padded = "0".repeat(32 - bits.length()) + bits;
        String reversed = new StringBuilder(padded).reverse().toString();
        return Integer.parseUnsignedInt(reversed, 2);
    }
}
