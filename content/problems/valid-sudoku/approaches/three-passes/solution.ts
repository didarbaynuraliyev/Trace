class Solution {
    isValidSudoku(board: string[][]): boolean {
        for (let r = 0; r < 9; r++) {
            const seen = new Set<string>();
            for (let c = 0; c < 9; c++) {
                if (this.repeats(board[r][c], seen)) {
                    return false;
                }
            }
        }
        for (let c = 0; c < 9; c++) {
            const seen = new Set<string>();
            for (let r = 0; r < 9; r++) {
                if (this.repeats(board[r][c], seen)) {
                    return false;
                }
            }
        }
        for (let box = 0; box < 9; box++) {
            const seen = new Set<string>();
            for (let k = 0; k < 9; k++) {
                const r = Math.floor(box / 3) * 3 + Math.floor(k / 3);
                const c = (box % 3) * 3 + (k % 3);
                if (this.repeats(board[r][c], seen)) {
                    return false;
                }
            }
        }
        return true;
    }

    private repeats(digit: string, seen: Set<string>): boolean {
        if (digit === ".") {
            return false;
        }
        if (seen.has(digit)) {
            return true;
        }
        seen.add(digit);
        return false;
    }
}
