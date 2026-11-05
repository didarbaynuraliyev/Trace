class Solution {
    public int[] plusOne(int[] digits) {
        StringBuilder text = new StringBuilder();
        for (int digit : digits) {
            text.append(digit);
        }
        java.math.BigInteger value = new java.math.BigInteger(text.toString());
        String sum = value.add(java.math.BigInteger.ONE).toString();
        int[] result = new int[sum.length()];
        for (int i = 0; i < sum.length(); i++) {
            result[i] = sum.charAt(i) - '0';
        }
        return result;
    }
}
