class Solution {
    public boolean isValid(String s) {
        String current = s;
        while (true) {
            StringBuilder next = new StringBuilder();
            for (int i = 0; i < current.length(); i++) {
                if (i + 1 < current.length() && isPair(current.charAt(i), current.charAt(i + 1))) {
                    i++;
                } else {
                    next.append(current.charAt(i));
                }
            }
            if (next.length() == current.length()) {
                return current.isEmpty();
            }
            current = next.toString();
        }
    }

    private boolean isPair(char open, char close) {
        return (open == '(' && close == ')')
                || (open == '[' && close == ']')
                || (open == '{' && close == '}');
    }
}
