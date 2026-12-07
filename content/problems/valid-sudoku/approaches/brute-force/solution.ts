class Solution {
    isValidSudoku(board: string[][]): boolean {
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                const digit = board[r][c];
                if (digit === ".") {
                    continue;
                }
                for (let k = 0; k < 9; k++) {
                    if (k !== c && board[r][k] === digit) {
                        return false;
                    }
                }
                for (let k = 0; k < 9; k++) {
                    if (k !== r && board[k][c] === digit) {
                        return false;
                    }
                }
                const top = Math.floor(r / 3) * 3;
                const left = Math.floor(c / 3) * 3;
                for (let i = top; i < top + 3; i++) {
                    for (let j = left; j < left + 3; j++) {
                        if ((i !== r || j !== c) && board[i][j] === digit) {
                            return false;
                        }
                    }
                }
            }
        }
        return true;
    }
}
