class Solution {
    isValidSudoku(board: string[][]): boolean {
        const rows = Array.from({ length: 9 }, () => new Set<string>());
        const cols = Array.from({ length: 9 }, () => new Set<string>());
        const boxes = Array.from({ length: 9 }, () => new Set<string>());
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                const digit = board[r][c];
                if (digit === ".") {
                    continue;
                }
                const box = Math.floor(r / 3) * 3 + Math.floor(c / 3);
                if (rows[r].has(digit) || cols[c].has(digit) || boxes[box].has(digit)) {
                    return false;
                }
                rows[r].add(digit);
                cols[c].add(digit);
                boxes[box].add(digit);
            }
        }
        return true;
    }
}
