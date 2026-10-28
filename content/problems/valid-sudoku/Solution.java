class Solution {
    public boolean isValidSudoku(char[][] board) {
        List<Set<Character>> rows = new ArrayList<>();
        List<Set<Character>> cols = new ArrayList<>();
        List<Set<Character>> boxes = new ArrayList<>();
        for (int i = 0; i < 9; i++) {
            rows.add(new HashSet<>());
            cols.add(new HashSet<>());
            boxes.add(new HashSet<>());
        }
        for (int r = 0; r < 9; r++) {
            for (int c = 0; c < 9; c++) {
                char digit = board[r][c];
                if (digit == '.') {
                    continue;
                }
                int box = (r / 3) * 3 + c / 3;
                if (rows.get(r).contains(digit)
                        || cols.get(c).contains(digit)
                        || boxes.get(box).contains(digit)) {
                    return false;
                }
                rows.get(r).add(digit);
                cols.get(c).add(digit);
                boxes.get(box).add(digit);
            }
        }
        return true;
    }
}
