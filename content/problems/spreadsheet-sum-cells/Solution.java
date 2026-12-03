class Sheet {
    private final int width;
    private final int[] values;
    private final List<Map<Integer, Integer>> sources = new ArrayList<>();
    private final List<Set<Integer>> dependents = new ArrayList<>();

    public Sheet(int rows, char lastColumn) {
        width = lastColumn - 'A' + 1;
        values = new int[rows * width];
        for (int cell = 0; cell < values.length; cell++) {
            sources.add(new HashMap<>());
            dependents.add(new HashSet<>());
        }
    }

    public void setValue(int row, char column, int value) {
        int cell = cellAt(row, column);
        detach(cell);
        values[cell] = value;
        refreshDownstream(cell);
    }

    public int getValue(int row, char column) {
        return values[cellAt(row, column)];
    }

    public int setSum(int row, char column, String[] ranges) {
        int cell = cellAt(row, column);
        detach(cell);
        for (String range : ranges) {
            addRange(cell, range);
        }
        values[cell] = evaluate(cell);
        refreshDownstream(cell);
        return values[cell];
    }

    private void addRange(int cell, String range) {
        String[] corners = range.split(":");
        int from = cellAt(corners[0]);
        int to = cellAt(corners[corners.length - 1]);
        for (int rowIndex = from / width; rowIndex <= to / width; rowIndex++) {
            for (int columnIndex = from % width; columnIndex <= to % width; columnIndex++) {
                int source = rowIndex * width + columnIndex;
                sources.get(cell).merge(source, 1, Integer::sum);
                dependents.get(source).add(cell);
            }
        }
    }

    private void detach(int cell) {
        for (int source : sources.get(cell).keySet()) {
            dependents.get(source).remove(cell);
        }
        sources.get(cell).clear();
    }

    private int evaluate(int cell) {
        int total = 0;
        for (Map.Entry<Integer, Integer> source : sources.get(cell).entrySet()) {
            total += values[source.getKey()] * source.getValue();
        }
        return total;
    }

    private void refreshDownstream(int cell) {
        for (int next : downstreamInOrder(cell)) {
            values[next] = evaluate(next);
        }
    }

    private List<Integer> downstreamInOrder(int cell) {
        List<Integer> finished = new ArrayList<>();
        visit(cell, new boolean[values.length], finished);
        Collections.reverse(finished);
        return finished.subList(1, finished.size());
    }

    private void visit(int cell, boolean[] seen, List<Integer> finished) {
        seen[cell] = true;
        for (int next : dependents.get(cell)) {
            if (!seen[next]) {
                visit(next, seen, finished);
            }
        }
        finished.add(cell);
    }

    private int cellAt(String name) {
        return cellAt(Integer.parseInt(name.substring(1)), name.charAt(0));
    }

    private int cellAt(int row, char column) {
        return (row - 1) * width + (column - 'A');
    }
}
