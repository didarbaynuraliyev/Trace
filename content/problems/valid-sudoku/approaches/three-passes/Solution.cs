public class Solution {
    public bool IsValidSudoku(char[][] board) {
        for (int r = 0; r < 9; r++) {
            var seen = new HashSet<char>();
            for (int c = 0; c < 9; c++) {
                char digit = board[r][c];
                if (digit != '.' && !seen.Add(digit)) {
                    return false;
                }
            }
        }
        for (int c = 0; c < 9; c++) {
            var seen = new HashSet<char>();
            for (int r = 0; r < 9; r++) {
                char digit = board[r][c];
                if (digit != '.' && !seen.Add(digit)) {
                    return false;
                }
            }
        }
        for (int box = 0; box < 9; box++) {
            var seen = new HashSet<char>();
            for (int k = 0; k < 9; k++) {
                char digit = board[(box / 3) * 3 + k / 3][(box % 3) * 3 + k % 3];
                if (digit != '.' && !seen.Add(digit)) {
                    return false;
                }
            }
        }
        return true;
    }
}
