class Solution {
    private static final int EMPTY = Integer.MAX_VALUE;
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public void wallsAndGates(int[][] rooms) {
        for (int r = 0; r < rooms.length; r++) {
            for (int c = 0; c < rooms[0].length; c++) {
                if (rooms[r][c] == EMPTY) {
                    rooms[r][c] = nearestGate(rooms, r, c);
                }
            }
        }
    }

    private int nearestGate(int[][] rooms, int startRow, int startCol) {
        int rows = rooms.length;
        int cols = rooms[0].length;
        Set<Integer> seen = new HashSet<>();
        Deque<int[]> queue = new ArrayDeque<>();
        seen.add(startRow * cols + startCol);
        queue.add(new int[] {startRow, startCol, 0});
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            for (int[] d : DIRECTIONS) {
                int nr = cell[0] + d[0];
                int nc = cell[1] + d[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && rooms[nr][nc] != -1 && seen.add(nr * cols + nc)) {
                    if (rooms[nr][nc] == 0) {
                        return cell[2] + 1;
                    }
                    queue.add(new int[] {nr, nc, cell[2] + 1});
                }
            }
        }
        return EMPTY;
    }
}
