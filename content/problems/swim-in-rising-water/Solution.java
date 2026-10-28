class Solution {
    public int swimInWater(int[][] grid) {
        int n = grid.length;
        boolean[][] seen = new boolean[n][n];
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        heap.offer(new int[] {grid[0][0], 0, 0});
        seen[0][0] = true;
        int[][] moves = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        int time = 0;
        while (true) {
            int[] cell = heap.poll();
            time = Math.max(time, cell[0]);
            int r = cell[1];
            int c = cell[2];
            if (r == n - 1 && c == n - 1) {
                return time;
            }
            for (int[] m : moves) {
                int nr = r + m[0];
                int nc = c + m[1];
                if (nr >= 0 && nr < n && nc >= 0 && nc < n && !seen[nr][nc]) {
                    seen[nr][nc] = true;
                    heap.offer(new int[] {grid[nr][nc], nr, nc});
                }
            }
        }
    }
}
