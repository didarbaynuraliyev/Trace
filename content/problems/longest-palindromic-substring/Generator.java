class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 10_000;
        tests.add(Map.of("s", withMarker(n, n / 3 + rnd.nextInt(20), 'b')));
        tests.add(Map.of("s", withMarker(n, n / 4 + rnd.nextInt(20), 'Q')));
        return tests;
    }

    private static String withMarker(int n, int at, char marker) {
        char[] chars = new char[n];
        Arrays.fill(chars, 'a');
        chars[at] = marker;
        return new String(chars);
    }
}
