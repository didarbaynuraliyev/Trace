class Solution {
    public List<String> generateParenthesis(int n) {
        List<String> result = new ArrayList<>();
        generate(new char[2 * n], 0, result);
        return result;
    }

    private void generate(char[] current, int pos, List<String> result) {
        if (pos == current.length) {
            if (isBalanced(current)) {
                result.add(new String(current));
            }
            return;
        }
        current[pos] = '(';
        generate(current, pos + 1, result);
        current[pos] = ')';
        generate(current, pos + 1, result);
    }

    private boolean isBalanced(char[] chars) {
        int balance = 0;
        for (char c : chars) {
            balance += c == '(' ? 1 : -1;
            if (balance < 0) {
                return false;
            }
        }
        return balance == 0;
    }
}
