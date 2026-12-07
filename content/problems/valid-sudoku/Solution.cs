public class Solution {
    public bool IsValidSudoku(char[][] board) {
        var rows = new HashSet<char>[9];
        var cols = new HashSet<char>[9];
        var boxes = new HashSet<char>[9];
        for (int i = 0; i < 9; i++) {
            rows[i] = [];
            cols[i] = [];
            boxes[i] = [];
        }
        for (int r = 0; r < 9; r++) {
            for (int c = 0; c < 9; c++) {
                char digit = board[r][c];
                if (digit == '.') {
                    continue;
                }
                int box = (r / 3) * 3 + c / 3;
                if (rows[r].Contains(digit) || cols[c].Contains(digit) || boxes[box].Contains(digit)) {
                    return false;
                }
                rows[r].Add(digit);
                cols[c].Add(digit);
                boxes[box].Add(digit);
            }
        }
        return true;
    }
}
