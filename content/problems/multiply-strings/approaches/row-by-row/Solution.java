class Solution {
    public String multiply(String num1, String num2) {
        if (num1.equals("0") || num2.equals("0")) {
            return "0";
        }
        int n = num2.length();
        String total = "0";
        for (int j = n - 1; j >= 0; j--) {
            int b = num2.charAt(j) - '0';
            String row = timesDigit(num1, b) + "0".repeat(n - 1 - j);
            total = add(total, row);
        }
        return total;
    }

    private String timesDigit(String number, int b) {
        StringBuilder row = new StringBuilder();
        int carry = 0;
        for (int i = number.length() - 1; i >= 0; i--) {
            int value = (number.charAt(i) - '0') * b + carry;
            row.append(value % 10);
            carry = value / 10;
        }
        if (carry > 0) {
            row.append(carry);
        }
        return row.reverse().toString();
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
}
