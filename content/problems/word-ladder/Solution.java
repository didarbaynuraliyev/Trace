class Solution {
    public int ladderLength(String beginWord, String endWord, List<String> wordList) {
        if (!wordList.contains(endWord)) {
            return 0;
        }
        Map<String, List<String>> buckets = bucketsOf(wordList);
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
                for (int i = 0; i < word.length(); i++) {
                    String pattern = pattern(word, i);
                    for (String next : buckets.getOrDefault(pattern, List.of())) {
                        if (visited.add(next)) {
                            queue.add(next);
                        }
                    }
                    buckets.remove(pattern);
                }
            }
            length++;
        }
        return 0;
    }

    private Map<String, List<String>> bucketsOf(List<String> words) {
        Map<String, List<String>> buckets = new HashMap<>();
        for (String word : words) {
            for (int i = 0; i < word.length(); i++) {
                buckets.computeIfAbsent(pattern(word, i), key -> new ArrayList<>()).add(word);
            }
        }
        return buckets;
    }

    private String pattern(String word, int i) {
        return word.substring(0, i) + '*' + word.substring(i + 1);
    }
}
