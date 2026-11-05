class Solution {
    public String multiply(String num1, String num2) {
        String total = "0";
        String remaining = num2;
        while (!remaining.equals("0")) {
            total = add(total, num1);
            remaining = decrement(remaining);
        }
        return total;
    }

    private String add(String a, String b) {
        StringBuilder sum = new StringBuilder();
        int i = a.length() - 1;
        int j = b.length() - 1;
        int carry = 0;
        while (i >= 0 || j >= 0 || carry > 0) {
            int digit = carry;
            if (i >= 0) {
                digit += a.charAt(i--) - '0';
            }
            if (j >= 0) {
                digit += b.charAt(j--) - '0';
            }
            sum.append(digit % 10);
            carry = digit / 10;
        }
        return sum.reverse().toString();
    }

    private String decrement(String number) {
        char[] digits = number.toCharArray();
        int i = digits.length - 1;
        while (digits[i] == '0') {
            digits[i] = '9';
            i--;
        }
        digits[i]--;
        if (digits[0] == '0' && digits.length > 1) {
            return new String(digits, 1, digits.length - 1);
        }
        return new String(digits);
    }
}
