class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int[] mixed = new int[300];
        for (int i = 0; i < mixed.length; i++) {
            mixed[i] = rnd.nextInt(101);
        }
        tests.add(Map.of("nums", mixed));
        int[] full = new int[300];
        Arrays.fill(full, 100);
        tests.add(Map.of("nums", full));
        return tests;
    }
}
