class Solution {
    public String balance(String text) {
        int openersToKeep = countOpenersToKeep(text);
        int open = 0;
        StringBuilder result = new StringBuilder();
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c == '(') {
                if (openersToKeep == 0) {
                    continue;
                }
                openersToKeep--;
                open++;
            } else if (c == ')') {
                if (open == 0) {
                    continue;
                }
                open--;
            }
            result.append(c);
        }
        return result.toString();
    }

    private int countOpenersToKeep(String text) {
        int openers = 0;
        int unclosed = 0;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c == '(') {
                openers++;
                unclosed++;
            } else if (c == ')' && unclosed > 0) {
                unclosed--;
            }
        }
        return openers - unclosed;
    }
}
