class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int k = 50_000;
        int[] nums = new int[k];
        for (int i = 0; i < k; i++) {
            nums[i] = rnd.nextInt(20_001) - 10_000;
        }
        List<String> ops = new ArrayList<>(List.of("KthLargest"));
        List<List<Object>> args = new ArrayList<>();
        args.add(List.of(k, nums));
        for (int i = 0; i < 100_000; i++) {
            ops.add("add");
            args.add(List.of(rnd.nextInt(20_001) - 10_000));
        }
        return List.of(Map.of("ops", ops, "args", args));
    }
}
