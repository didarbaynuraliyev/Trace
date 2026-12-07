class Solution:
    def is_valid_sudoku(self, board: list[list[str]]) -> bool:
        for r in range(9):
            for c in range(9):
                digit = board[r][c]
                if digit == ".":
                    continue
                for k in range(9):
                    if k != c and board[r][k] == digit:
                        return False
                for k in range(9):
                    if k != r and board[k][c] == digit:
                        return False
                top, left = (r // 3) * 3, (c // 3) * 3
                for i in range(top, top + 3):
                    for j in range(left, left + 3):
                        if (i != r or j != c) and board[i][j] == digit:
                            return False
        return True
