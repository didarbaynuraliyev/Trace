class Solution {
    public int ladderLength(String beginWord, String endWord, List<String> wordList) {
        if (!wordList.contains(endWord)) {
            return 0;
        }
        Set<String> visited = new HashSet<>();
        Deque<String> queue = new ArrayDeque<>();
        queue.add(beginWord);
        visited.add(beginWord);
        int length = 1;
        while (!queue.isEmpty()) {
            for (int size = queue.size(); size > 0; size--) {
                String word = queue.poll();
                if (word.equals(endWord)) {
                    return length;
                }
                for (String next : wordList) {
                    if (oneLetterApart(word, next) && visited.add(next)) {
                        queue.add(next);
                    }
                }
            }
            length++;
        }
        return 0;
    }

    private boolean oneLetterApart(String a, String b) {
        int differences = 0;
        for (int i = 0; i < a.length() && differences <= 1; i++) {
            if (a.charAt(i) != b.charAt(i)) {
                differences++;
            }
        }
        return differences == 1;
    }
}
