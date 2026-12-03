class Solution {
    public int evaluate(String expression) {
        String current = expression.replace(" ", "");
        while (true) {
            int at = firstOperator(current, "*/");
            if (at < 0) {
                at = firstOperator(current, "+-");
            }
            if (at < 0) {
                return Integer.parseInt(current);
            }
            current = reduceAt(current, at);
        }
    }

    private int firstOperator(String current, String operators) {
        for (int i = 1; i < current.length(); i++) {
            if (operators.indexOf(current.charAt(i)) >= 0) {
                return i;
            }
        }
        return -1;
    }

    private String reduceAt(String current, int at) {
        int start = at - 1;
        while (start > 0 && Character.isDigit(current.charAt(start - 1))) {
            start--;
        }
        if (start == 1 && current.charAt(0) == '-') {
            start = 0;
        }
        int end = at + 1;
        while (end < current.length() && Character.isDigit(current.charAt(end))) {
            end++;
        }
        int left = Integer.parseInt(current.substring(start, at));
        int right = Integer.parseInt(current.substring(at + 1, end));
        return current.substring(0, start) + apply(current.charAt(at), left, right) + current.substring(end);
    }

    private int apply(char operator, int left, int right) {
        return switch (operator) {
            case '+' -> left + right;
            case '-' -> left - right;
            case '*' -> left * right;
            default -> left / right;
        };
    }
}
