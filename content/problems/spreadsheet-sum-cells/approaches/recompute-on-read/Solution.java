class Sheet {
    private final int width;
    private final int[] values;
    private final List<List<Integer>> sources = new ArrayList<>();

    public Sheet(int rows, char lastColumn) {
        width = lastColumn - 'A' + 1;
        values = new int[rows * width];
        for (int cell = 0; cell < values.length; cell++) {
            sources.add(new ArrayList<>());
        }
    }

    public void setValue(int row, char column, int value) {
        int cell = cellAt(row, column);
        sources.get(cell).clear();
        values[cell] = value;
    }

    public int getValue(int row, char column) {
        return evaluate(cellAt(row, column));
    }

    public int setSum(int row, char column, String[] ranges) {
        int cell = cellAt(row, column);
        sources.get(cell).clear();
        for (String range : ranges) {
            addRange(cell, range);
        }
        return evaluate(cell);
    }

    private void addRange(int cell, String range) {
        String[] corners = range.split(":");
        int from = cellAt(corners[0]);
        int to = cellAt(corners[corners.length - 1]);
        for (int rowIndex = from / width; rowIndex <= to / width; rowIndex++) {
            for (int columnIndex = from % width; columnIndex <= to % width; columnIndex++) {
                sources.get(cell).add(rowIndex * width + columnIndex);
            }
        }
    }

    private int evaluate(int cell) {
        if (sources.get(cell).isEmpty()) {
            return values[cell];
        }
        int total = 0;
        for (int source : sources.get(cell)) {
            total += evaluate(source);
        }
        return total;
    }

    private int cellAt(String name) {
        return cellAt(Integer.parseInt(name.substring(1)), name.charAt(0));
    }

    private int cellAt(int row, char column) {
        return (row - 1) * width + (column - 'A');
    }
}
