class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        return List.of(session(rnd, 1500, 1500, 30), session(rnd, 1500, 1500, 8));
    }

    private static Map<String, Object> session(Random rnd, int adds, int counts, int side) {
        List<String> ops = new ArrayList<>(List.of("DetectSquares"));
        List<List<Object>> args = new ArrayList<>();
        args.add(List.of());
        for (int i = 0; i < adds; i++) {
            ops.add("add");
            args.add(List.of(new int[] {rnd.nextInt(side), rnd.nextInt(side)}));
        }
        for (int i = 0; i < counts; i++) {
            ops.add("count");
            args.add(List.of(new int[] {rnd.nextInt(side), rnd.nextInt(side)}));
        }
        return Map.of("ops", ops, "args", args);
    }
}
