class Solution {
    public boolean validTree(int n, int[][] edges) {
        if (edges.length != n - 1) {
            return false;
        }
        int[] group = new int[n];
        for (int i = 0; i < n; i++) {
            group[i] = i;
        }
        for (int[] edge : edges) {
            int keep = group[edge[0]];
            int gone = group[edge[1]];
            if (keep == gone) {
                return false;
            }
            for (int i = 0; i < n; i++) {
                if (group[i] == gone) {
                    group[i] = keep;
                }
            }
        }
        return true;
    }
}
