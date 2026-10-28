class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 150_000;
        List<String> ops = new ArrayList<>(List.of("MinStack"));
        List<List<Integer>> args = new ArrayList<>();
        args.add(List.of());
        for (int i = 0; i < n; i++) {
            ops.add("push");
            args.add(List.of(1_000_000 - i + rnd.nextInt(3)));
        }
        for (int i = 0; i < n; i++) {
            ops.add("getMin");
            args.add(List.of());
        }
        return List.of(Map.of("ops", ops, "args", args));
    }
}
