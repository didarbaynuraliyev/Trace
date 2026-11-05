class Solution {
    public List<List<String>> partition(String s) {
        int n = s.length();
        boolean[][] palindrome = new boolean[n][n];
        for (int lo = n - 1; lo >= 0; lo--) {
            for (int hi = lo; hi < n; hi++) {
                palindrome[lo][hi] = s.charAt(lo) == s.charAt(hi) && (hi - lo < 2 || palindrome[lo + 1][hi - 1]);
            }
        }
        List<List<String>> result = new ArrayList<>();
        backtrack(s, 0, palindrome, new ArrayList<>(), result);
        return result;
    }

    private void backtrack(String s, int start, boolean[][] palindrome, List<String> parts, List<List<String>> result) {
        if (start == s.length()) {
            result.add(new ArrayList<>(parts));
            return;
        }
        for (int end = start; end < s.length(); end++) {
            if (!palindrome[start][end]) {
                continue;
            }
            parts.add(s.substring(start, end + 1));
            backtrack(s, end + 1, palindrome, parts, result);
            parts.remove(parts.size() - 1);
        }
    }
}
