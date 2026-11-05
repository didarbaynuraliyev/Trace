class Solution {
    public int[] plusOne(int[] digits) {
        int n = digits.length;
        int[] result = new int[n + 1];
        int carry = 1;
        for (int i = n - 1; i >= 0; i--) {
            int total = digits[i] + carry;
            result[i + 1] = total % 10;
            carry = total / 10;
        }
        if (carry == 0) {
            return Arrays.copyOfRange(result, 1, n + 1);
        }
        result[0] = 1;
        return result;
    }
}
