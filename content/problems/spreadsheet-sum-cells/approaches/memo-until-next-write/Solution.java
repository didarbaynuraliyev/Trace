class Sheet {
    private final int width;
    private final int[] values;
    private final List<Map<Integer, Integer>> sources = new ArrayList<>();
    private final int[] cached;
    private final int[] cachedAt;
    private int version = 1;

    public Sheet(int rows, char lastColumn) {
        width = lastColumn - 'A' + 1;
        values = new int[rows * width];
        cached = new int[values.length];
        cachedAt = new int[values.length];
        for (int cell = 0; cell < values.length; cell++) {
            sources.add(new HashMap<>());
        }
    }

    public void setValue(int row, char column, int value) {
        int cell = cellAt(row, column);
        sources.get(cell).clear();
        values[cell] = value;
        version++;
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
        version++;
        return evaluate(cell);
    }

    private void addRange(int cell, String range) {
        String[] corners = range.split(":");
        int from = cellAt(corners[0]);
        int to = cellAt(corners[corners.length - 1]);
        for (int rowIndex = from / width; rowIndex <= to / width; rowIndex++) {
            for (int columnIndex = from % width; columnIndex <= to % width; columnIndex++) {
                sources.get(cell).merge(rowIndex * width + columnIndex, 1, Integer::sum);
            }
        }
    }

    private int evaluate(int cell) {
        if (sources.get(cell).isEmpty()) {
            return values[cell];
        }
        if (cachedAt[cell] == version) {
            return cached[cell];
        }
        int total = 0;
        for (Map.Entry<Integer, Integer> source : sources.get(cell).entrySet()) {
            total += evaluate(source.getKey()) * source.getValue();
        }
        cached[cell] = total;
        cachedAt[cell] = version;
        return total;
    }

    private int cellAt(String name) {
        return cellAt(Integer.parseInt(name.substring(1)), name.charAt(0));
    }

    private int cellAt(int row, char column) {
        return (row - 1) * width + (column - 'A');
    }
}
