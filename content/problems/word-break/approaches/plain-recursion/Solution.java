class Solution {
    public boolean wordBreak(String s, List<String> wordDict) {
        return canSplit(s, 0, wordDict);
    }

    private boolean canSplit(String s, int start, List<String> wordDict) {
        if (start == s.length()) {
            return true;
        }
        for (String word : wordDict) {
            if (s.startsWith(word, start) && canSplit(s, start + word.length(), wordDict)) {
                return true;
            }
        }
        return false;
    }
}
