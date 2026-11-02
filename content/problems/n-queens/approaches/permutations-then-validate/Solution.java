class Solution {
    public List<List<String>> solveNQueens(int n) {
        List<List<String>> result = new ArrayList<>();
        permute(new int[n], 0, new boolean[n], result);
        return result;
    }

    private void permute(int[] queens, int row, boolean[] used, List<List<String>> result) {
        int n = queens.length;
        if (row == n) {
            if (valid(queens)) {
                result.add(draw(queens));
            }
            return;
        }
        for (int col = 0; col < n; col++) {
            if (used[col]) {
                continue;
            }
            used[col] = true;
            queens[row] = col;
            permute(queens, row + 1, used, result);
            used[col] = false;
        }
    }

    private boolean valid(int[] queens) {
        for (int a = 0; a < queens.length; a++) {
            for (int b = a + 1; b < queens.length; b++) {
                if (Math.abs(queens[a] - queens[b]) == b - a) {
                    return false;
                }
            }
        }
        return true;
    }

    private List<String> draw(int[] queens) {
        List<String> rows = new ArrayList<>();
        for (int col : queens) {
            char[] line = new char[queens.length];
            Arrays.fill(line, '.');
            line[col] = 'Q';
            rows.add(new String(line));
        }
        return rows;
    }
}
