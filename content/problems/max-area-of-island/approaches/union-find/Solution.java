class Solution {
    private int[] parent;
    private int[] size;

    public int maxAreaOfIsland(int[][] grid) {
        int rows = grid.length;
        int cols = grid[0].length;
        parent = new int[rows * cols];
        size = new int[rows * cols];
        int best = 0;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != 1) {
                    continue;
                }
                int id = r * cols + c;
                parent[id] = id;
                size[id] = 1;
                if (r > 0 && grid[r - 1][c] == 1) {
                    union(id, id - cols);
                }
                if (c > 0 && grid[r][c - 1] == 1) {
                    union(id, id - 1);
                }
                best = Math.max(best, size[find(id)]);
            }
        }
        return best;
    }

    private int find(int x) {
        if (parent[x] != x) {
            parent[x] = find(parent[x]);
        }
        return parent[x];
    }

    private void union(int a, int b) {
        int rootA = find(a);
        int rootB = find(b);
        if (rootA == rootB) {
            return;
        }
        if (size[rootA] < size[rootB]) {
            int swap = rootA;
            rootA = rootB;
            rootB = swap;
        }
        parent[rootB] = rootA;
        size[rootA] += size[rootB];
    }
}
