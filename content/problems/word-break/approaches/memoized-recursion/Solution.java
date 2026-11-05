class Solution {
    public boolean wordBreak(String s, List<String> wordDict) {
        return canSplit(s, 0, wordDict, new Boolean[s.length()]);
    }

    private boolean canSplit(String s, int start, List<String> wordDict, Boolean[] memo) {
        if (start == s.length()) {
            return true;
        }
        if (memo[start] != null) {
            return memo[start];
        }
        for (String word : wordDict) {
            if (s.startsWith(word, start) && canSplit(s, start + word.length(), wordDict, memo)) {
                memo[start] = true;
                return true;
            }
        }
        memo[start] = false;
        return false;
    }
}
