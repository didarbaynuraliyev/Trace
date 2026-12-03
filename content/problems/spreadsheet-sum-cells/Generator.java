class Generator {
    private static final int SIDE = 26;

    static List<Map<String, Object>> generate(Random rnd) {
        return List.of(ladder(rnd), doubling(rnd), wide(rnd));
    }

    private static Map<String, Object> ladder(Random rnd) {
        Session s = new Session();
        s.setValue(SIDE * SIDE - 1, -1);
        s.setValue(0, 1);
        s.setValue(1, 1);
        for (int cell = 2; cell + 1 < SIDE * SIDE - 2; cell += 2) {
            String[] ranges = {name(cell - 2), name(cell - 1), name(SIDE * SIDE - 1)};
            s.setSum(cell, ranges);
            s.setSum(cell + 1, ranges);
        }
        s.setSum(SIDE * SIDE - 2, new String[] {"A1:X26"});
        for (int round = 0; round < 300; round++) {
            s.setValue(rnd.nextInt(2), 1);
            s.getValue(SIDE * SIDE - 2);
            s.getValue(rnd.nextInt(SIDE * SIDE - 2));
        }
        return s.toTest();
    }

    private static Map<String, Object> doubling(Random rnd) {
        Session s = new Session();
        s.setValue(SIDE * SIDE - 1, -1);
        s.setValue(0, 1);
        for (int cell = 1; cell < SIDE * SIDE - 1; cell++) {
            s.setSum(cell, new String[] {name(cell - 1), name(cell - 1), name(SIDE * SIDE - 1)});
        }
        for (int round = 0; round < 300; round++) {
            s.setValue(0, 1);
            s.getValue(SIDE * SIDE - 2);
            s.getValue(rnd.nextInt(SIDE * SIDE - 1));
        }
        return s.toTest();
    }

    private static Map<String, Object> wide(Random rnd) {
        Session s = new Session();
        for (int column = 0; column < SIDE - 1; column++) {
            s.setValue(column, 1);
        }
        for (int row = 1; row < SIDE; row++) {
            s.setValue(row * SIDE + SIDE - 1, -(SIDE - 2));
            String above = "A" + row + ":Y" + row;
            for (int column = 0; column < SIDE - 1; column++) {
                s.setSum(row * SIDE + column, new String[] {above, name(row * SIDE + SIDE - 1)});
            }
        }
        for (int round = 0; round < 100; round++) {
            s.setValue(rnd.nextInt(SIDE - 1), 1);
            s.getValue(SIDE * SIDE - 2);
        }
        return s.toTest();
    }

    private static String name(int cell) {
        return (char) ('A' + cell % SIDE) + String.valueOf(cell / SIDE + 1);
    }

    private static final class Session {
        private final List<String> ops = new ArrayList<>(List.of("Sheet"));
        private final List<List<Object>> args = new ArrayList<>();

        Session() {
            args.add(List.of(SIDE, 'Z'));
        }

        void setValue(int cell, int value) {
            ops.add("setValue");
            args.add(List.of(cell / SIDE + 1, (char) ('A' + cell % SIDE), value));
        }

        void getValue(int cell) {
            ops.add("getValue");
            args.add(List.of(cell / SIDE + 1, (char) ('A' + cell % SIDE)));
        }

        void setSum(int cell, String[] ranges) {
            ops.add("setSum");
            args.add(List.of(cell / SIDE + 1, (char) ('A' + cell % SIDE), ranges));
        }

        Map<String, Object> toTest() {
            return Map.of("ops", ops, "args", args);
        }
    }
}
