class Solution {
    private int index;

    public int evalRPN(String[] tokens) {
        index = tokens.length - 1;
        return eval(tokens);
    }

    private int eval(String[] tokens) {
        String token = tokens[index--];
        if (token.length() == 1 && "+-*/".contains(token)) {
            int right = eval(tokens);
            int left = eval(tokens);
            return switch (token) {
                case "+" -> left + right;
                case "-" -> left - right;
                case "*" -> left * right;
                default -> left / right;
            };
        }
        return Integer.parseInt(token);
    }
}
