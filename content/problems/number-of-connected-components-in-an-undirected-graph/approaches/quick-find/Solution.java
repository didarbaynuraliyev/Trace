class Solution {
    public int countComponents(int n, int[][] edges) {
        int[] group = new int[n];
        for (int i = 0; i < n; i++) {
            group[i] = i;
        }
        int components = n;
        for (int[] edge : edges) {
            int keep = group[edge[0]];
            int gone = group[edge[1]];
            if (keep == gone) {
                continue;
            }
            for (int i = 0; i < n; i++) {
                if (group[i] == gone) {
                    group[i] = keep;
                }
            }
            components--;
        }
        return components;
    }
}
