class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        String openers = "([{";
        String closers = ")]}";
        int depth = 100_000;
        int[] kinds = new int[depth];
        StringBuilder nested = new StringBuilder();
        for (int k = 0; k < depth; k++) {
            kinds[k] = rnd.nextInt(3);
            nested.append(openers.charAt(kinds[k]));
        }
        for (int k = depth - 1; k >= 0; k--) {
            nested.append(closers.charAt(kinds[k]));
        }
        StringBuilder broken = new StringBuilder(nested);
        broken.setCharAt(broken.length() - 1, closers.charAt((kinds[0] + 1) % 3));
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("s", nested.toString()));
        tests.add(Map.of("s", broken.toString()));
        return tests;
    }
}
