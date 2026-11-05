class Solution {
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public List<List<Integer>> pacificAtlantic(int[][] heights) {
        List<List<Integer>> both = new ArrayList<>();
        for (int r = 0; r < heights.length; r++) {
            for (int c = 0; c < heights[0].length; c++) {
                if (reachesBoth(heights, r, c)) {
                    both.add(List.of(r, c));
                }
            }
        }
        return both;
    }

    private boolean reachesBoth(int[][] heights, int startRow, int startCol) {
        int rows = heights.length;
        int cols = heights[0].length;
        boolean[][] seen = new boolean[rows][cols];
        boolean pacific = false;
        boolean atlantic = false;
        Deque<int[]> queue = new ArrayDeque<>();
        seen[startRow][startCol] = true;
        queue.add(new int[] {startRow, startCol});
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            int r = cell[0];
            int c = cell[1];
            pacific |= r == 0 || c == 0;
            atlantic |= r == rows - 1 || c == cols - 1;
            if (pacific && atlantic) {
                return true;
            }
            for (int[] d : DIRECTIONS) {
                int nr = r + d[0];
                int nc = c + d[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !seen[nr][nc] && heights[nr][nc] <= heights[r][c]) {
                    seen[nr][nc] = true;
                    queue.add(new int[] {nr, nc});
                }
            }
        }
        return false;
    }
}
