Build a small spreadsheet whose cells hold either a number or a **live sum** of other cells.

Rows are numbered from `1`, columns are letters from `'A'`, and a cell is named by its column and row, like `"B3"`. Every cell starts at `0`.

Implement the `Sheet` class:

- `Sheet(int rows, char lastColumn)` creates a sheet with rows `1..rows` and columns `'A'..lastColumn`.
- `void setValue(int row, char column, int value)` stores a plain number in the cell. If the cell was a sum, it stops being one.
- `int getValue(int row, char column)` returns the cell's current value.
- `int setSum(int row, char column, String[] ranges)` turns the cell into the sum of `ranges`, replacing whatever it held before, and returns its new value.

Each range is either a single cell such as `"B3"` or a rectangle such as `"A1:C2"`, written as its top-left and bottom-right cells. A cell that is covered several times, by repeating it or by overlapping rectangles, counts once per time it is covered.

A sum cell stays live: whenever a cell it covers changes, directly or because it is a sum itself, its value changes too. It keeps following its ranges until `setValue` or another `setSum` replaces it.

### Constraints

- `1 ≤ rows ≤ 26` and `'A' ≤ lastColumn ≤ 'Z'`
- Every call names a cell inside the sheet, and every range lies inside the sheet.
- `-1000 ≤ value ≤ 1000`
- `1 ≤ ranges.length ≤ 10`
- No sum ever depends on itself, directly or through other sum cells.
- Every cell value fits in an `int` at all times.
- At most `2000` calls in total.
