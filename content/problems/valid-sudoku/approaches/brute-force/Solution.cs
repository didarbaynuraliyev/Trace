public class Solution {
    public bool IsValidSudoku(char[][] board) {
        for (int r = 0; r < 9; r++) {
            for (int c = 0; c < 9; c++) {
                char digit = board[r][c];
                if (digit == '.') {
                    continue;
                }
                for (int k = 0; k < 9; k++) {
                    if (k != c && board[r][k] == digit) {
                        return false;
                    }
                }
                for (int k = 0; k < 9; k++) {
                    if (k != r && board[k][c] == digit) {
                        return false;
                    }
                }
                int top = (r / 3) * 3;
                int left = (c / 3) * 3;
                for (int i = top; i < top + 3; i++) {
                    for (int j = left; j < left + 3; j++) {
                        if ((i != r || j != c) && board[i][j] == digit) {
                            return false;
                        }
                    }
                }
            }
        }
        return true;
    }
}
