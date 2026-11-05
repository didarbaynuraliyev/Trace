class Solution {
    public boolean checkValidString(String s) {
        return canBalance(s, 0, 0);
    }

    private boolean canBalance(String s, int i, int open) {
        if (open < 0) {
            return false;
        }
        if (i == s.length()) {
            return open == 0;
        }
        char c = s.charAt(i);
        if (c == '(') {
            return canBalance(s, i + 1, open + 1);
        }
        if (c == ')') {
            return canBalance(s, i + 1, open - 1);
        }
        return canBalance(s, i + 1, open + 1)
            || canBalance(s, i + 1, open)
            || canBalance(s, i + 1, open - 1);
    }
}
