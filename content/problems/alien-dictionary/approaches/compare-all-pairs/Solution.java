class Solution {
    public String alienOrder(String[] words) {
        boolean[][] before = new boolean[26][26];
        int[] indegree = new int[26];
        for (int i = 0; i < words.length; i++) {
            for (int k = i + 1; k < words.length; k++) {
                String a = words[i];
                String b = words[k];
                int j = 0;
                while (j < a.length() && j < b.length() && a.charAt(j) == b.charAt(j)) {
                    j++;
                }
                if (j == a.length() || j == b.length()) {
                    if (a.length() > b.length()) {
                        return "";
                    }
                } else {
                    int x = a.charAt(j) - 'a';
                    int y = b.charAt(j) - 'a';
                    if (!before[x][y]) {
                        before[x][y] = true;
                        indegree[y]++;
                    }
                }
            }
        }
        return topoOrder(lettersIn(words), before, indegree);
    }

    private boolean[] lettersIn(String[] words) {
        boolean[] present = new boolean[26];
        for (String word : words) {
            for (char ch : word.toCharArray()) {
                present[ch - 'a'] = true;
            }
        }
        return present;
    }

    private String topoOrder(boolean[] present, boolean[][] before, int[] indegree) {
        Deque<Integer> ready = new ArrayDeque<>();
        int letters = 0;
        for (int c = 0; c < 26; c++) {
            if (present[c]) {
                letters++;
                if (indegree[c] == 0) {
                    ready.add(c);
                }
            }
        }
        StringBuilder order = new StringBuilder();
        while (!ready.isEmpty()) {
            int c = ready.poll();
            order.append((char) ('a' + c));
            for (int next = 0; next < 26; next++) {
                if (before[c][next] && --indegree[next] == 0) {
                    ready.add(next);
                }
            }
        }
        return order.length() == letters ? order.toString() : "";
    }
}
