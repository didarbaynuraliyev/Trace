class Solution {
    public String balance(String text) {
        StringBuilder current = new StringBuilder(text);
        int stray = findStray(current);
        while (stray >= 0) {
            current.deleteCharAt(stray);
            stray = findStray(current);
        }
        return current.toString();
    }

    private int findStray(StringBuilder current) {
        int open = 0;
        for (int i = 0; i < current.length(); i++) {
            char c = current.charAt(i);
            if (c == '(') {
                open++;
            } else if (c == ')') {
                if (open == 0) {
                    return i;
                }
                open--;
            }
        }
        return open > 0 ? current.lastIndexOf("(") : -1;
    }
}
