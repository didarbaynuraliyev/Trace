class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        List<String> ops = new ArrayList<>(List.of("TimeMap"));
        List<List<Object>> args = new ArrayList<>();
        args.add(List.of());
        for (int i = 0; i < n; i++) {
            ops.add("set");
            args.add(List.of("sensor", "v" + i, 10 * (i + 1)));
        }
        for (int i = 0; i < n; i++) {
            ops.add("get");
            int slot = n / 4 + rnd.nextInt(n / 2);
            args.add(List.of("sensor", 10 * (slot + 1) + rnd.nextInt(10)));
        }
        return List.of(Map.of("ops", ops, "args", args));
    }
}
