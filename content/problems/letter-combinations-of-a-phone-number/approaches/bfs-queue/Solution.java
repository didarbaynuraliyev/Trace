class Solution {
    private static final String[] KEYS = {"", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"};

    public List<String> letterCombinations(String digits) {
        if (digits.isEmpty()) {
            return new ArrayList<>();
        }
        Deque<String> queue = new ArrayDeque<>();
        queue.add("");
        for (int index = 0; index < digits.length(); index++) {
            String letters = KEYS[digits.charAt(index) - '0'];
            for (int size = queue.size(); size > 0; size--) {
                String prefix = queue.poll();
                for (char letter : letters.toCharArray()) {
                    queue.add(prefix + letter);
                }
            }
        }
        return new ArrayList<>(queue);
    }
}
