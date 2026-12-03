class Solution {
    public String balance(String text) {
        boolean[] removed = new boolean[text.length()];
        Deque<Integer> openPositions = new ArrayDeque<>();
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c == '(') {
                openPositions.push(i);
            } else if (c == ')') {
                if (openPositions.isEmpty()) {
                    removed[i] = true;
                } else {
                    openPositions.pop();
                }
            }
        }
        for (int position : openPositions) {
            removed[position] = true;
        }
        StringBuilder result = new StringBuilder();
        for (int i = 0; i < text.length(); i++) {
            if (!removed[i]) {
                result.append(text.charAt(i));
            }
        }
        return result.toString();
    }
}
