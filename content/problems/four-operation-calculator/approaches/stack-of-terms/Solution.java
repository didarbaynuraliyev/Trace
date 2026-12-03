class Solution {
    public int evaluate(String expression) {
        Deque<Integer> terms = new ArrayDeque<>();
        int number = 0;
        char pending = '+';
        for (int i = 0; i <= expression.length(); i++) {
            char c = i < expression.length() ? expression.charAt(i) : '+';
            if (Character.isDigit(c)) {
                number = number * 10 + (c - '0');
            } else if (c != ' ') {
                switch (pending) {
                    case '+' -> terms.push(number);
                    case '-' -> terms.push(-number);
                    case '*' -> terms.push(terms.pop() * number);
                    default -> terms.push(terms.pop() / number);
                }
                pending = c;
                number = 0;
            }
        }
        int total = 0;
        for (int term : terms) {
            total += term;
        }
        return total;
    }
}
