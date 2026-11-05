class Solution {
    public boolean wordBreak(String s, List<String> wordDict) {
        Set<String> words = new HashSet<>(wordDict);
        int maxLen = 0;
        for (String word : wordDict) {
            maxLen = Math.max(maxLen, word.length());
        }
        int n = s.length();
        boolean[] seen = new boolean[n + 1];
        Deque<Integer> queue = new ArrayDeque<>();
        seen[0] = true;
        queue.add(0);
        while (!queue.isEmpty()) {
            int start = queue.poll();
            if (start == n) {
                return true;
            }
            for (int end = start + 1; end <= Math.min(n, start + maxLen); end++) {
                if (!seen[end] && words.contains(s.substring(start, end))) {
                    seen[end] = true;
                    queue.add(end);
                }
            }
        }
        return false;
    }
}
