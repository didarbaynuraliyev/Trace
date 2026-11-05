class Solution {
    private int[] parent;
    private int[] rank;

    public int numIslands(char[][] grid) {
        int rows = grid.length;
        int cols = grid[0].length;
        parent = new int[rows * cols];
        rank = new int[rows * cols];
        int islands = 0;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != '1') {
                    continue;
                }
                int id = r * cols + c;
                parent[id] = id;
                islands++;
                if (r > 0 && grid[r - 1][c] == '1' && union(id, id - cols)) {
                    islands--;
                }
                if (c > 0 && grid[r][c - 1] == '1' && union(id, id - 1)) {
                    islands--;
                }
            }
        }
        return islands;
    }

    private int find(int x) {
        if (parent[x] != x) {
            parent[x] = find(parent[x]);
        }
        return parent[x];
    }

    private boolean union(int a, int b) {
        int rootA = find(a);
        int rootB = find(b);
        if (rootA == rootB) {
            return false;
        }
        if (rank[rootA] < rank[rootB]) {
            parent[rootA] = rootB;
        } else if (rank[rootA] > rank[rootB]) {
            parent[rootB] = rootA;
        } else {
            parent[rootB] = rootA;
            rank[rootA]++;
        }
        return true;
    }
}
