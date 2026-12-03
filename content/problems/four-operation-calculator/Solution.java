class Solution {
    public int evaluate(String expression) {
        int total = 0;
        int term = 0;
        int number = 0;
        char pending = '+';
        for (int i = 0; i <= expression.length(); i++) {
            char c = i < expression.length() ? expression.charAt(i) : '+';
            if (Character.isDigit(c)) {
                number = number * 10 + (c - '0');
            } else if (c != ' ') {
                if (pending == '+' || pending == '-') {
                    total += term;
                    term = pending == '+' ? number : -number;
                } else {
                    term = pending == '*' ? term * number : term / number;
                }
                pending = c;
                number = 0;
            }
        }
        return total + term;
    }
}
