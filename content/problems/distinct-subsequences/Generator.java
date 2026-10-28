class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        String head = "a".repeat(12) + "bc";
        String trap = "a".repeat(600) + "cb";
        tests.add(Map.of("s", sprinkle(head + trap, 'd', 23, 300, rnd), "t", head));
        String word = "x" + "a".repeat(8) + "yz";
        String decoy = "x" + "a".repeat(400) + "zy";
        tests.add(Map.of("s", sprinkle(word + decoy, 'b', 22, 500, rnd), "t", word));
        tests.add(Map.of("s", random(1000, 'a', 6, rnd), "t", random(4, 'a', 6, rnd)));
        return tests;
    }

    private static String sprinkle(String base, char from, int letters, int count, Random rnd) {
        StringBuilder s = new StringBuilder(base);
        for (int k = 0; k < count; k++) {
            s.insert(rnd.nextInt(s.length() + 1), (char) (from + rnd.nextInt(letters)));
        }
        return s.toString();
    }

    private static String random(int length, char from, int letters, Random rnd) {
        StringBuilder s = new StringBuilder();
        for (int k = 0; k < length; k++) {
            s.append((char) (from + rnd.nextInt(letters)));
        }
        return s.toString();
    }
}
