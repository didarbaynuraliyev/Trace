class Solution:
    def is_valid_sudoku(self, board: list[list[str]]) -> bool:
        for r in range(9):
            seen = set()
            for c in range(9):
                digit = board[r][c]
                if digit != "." and digit in seen:
                    return False
                seen.add(digit)
        for c in range(9):
            seen = set()
            for r in range(9):
                digit = board[r][c]
                if digit != "." and digit in seen:
                    return False
                seen.add(digit)
        for box in range(9):
            seen = set()
            for k in range(9):
                digit = board[(box // 3) * 3 + k // 3][(box % 3) * 3 + k % 3]
                if digit != "." and digit in seen:
                    return False
                seen.add(digit)
        return True
