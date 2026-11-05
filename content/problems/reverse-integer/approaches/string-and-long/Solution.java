class Solution {
    public int reverse(int x) {
        String digits = Long.toString(Math.abs((long) x));
        String reversed = new StringBuilder(digits).reverse().toString();
        long value = Long.parseLong(reversed);
        if (x < 0) {
            value = -value;
        }
        if (value > Integer.MAX_VALUE || value < Integer.MIN_VALUE) {
            return 0;
        }
        return (int) value;
    }
}
