class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int capacity = 100_000;
        List<String> ops = new ArrayList<>(List.of("LRUCache"));
        List<List<Integer>> args = new ArrayList<>();
        args.add(List.of(capacity));
        for (int key = 0; key < capacity; key++) {
            ops.add("put");
            args.add(List.of(key, rnd.nextInt(1_000_000_000)));
        }
        int next = capacity;
        for (int i = 0; i < 50_000; i++) {
            ops.add("get");
            args.add(List.of(rnd.nextInt(next)));
            ops.add("put");
            args.add(List.of(next++, rnd.nextInt(1_000_000_000)));
        }
        return List.of(Map.of("ops", ops, "args", args));
    }
}
