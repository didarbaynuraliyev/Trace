class Solution {
    public String multiply(String num1, String num2) {
        int m = num1.length();
        int n = num2.length();
        int[] product = new int[m + n];
        for (int i = m - 1; i >= 0; i--) {
            int a = num1.charAt(i) - '0';
            for (int j = n - 1; j >= 0; j--) {
                int b = num2.charAt(j) - '0';
                int total = product[i + j + 1] + a * b;
                product[i + j + 1] = total % 10;
                product[i + j] += total / 10;
            }
        }
        StringBuilder result = new StringBuilder();
        for (int digit : product) {
            if (result.length() == 0 && digit == 0) {
                continue;
            }
            result.append(digit);
        }
        return result.length() == 0 ? "0" : result.toString();
    }
}
