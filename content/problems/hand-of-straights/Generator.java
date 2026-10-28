class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 200_000;
        int groupSize = 4;
        int[] valid = new int[n];
        int top = 0;
        for (int g = 0; g < n / groupSize; g++) {
            int first = rnd.nextInt(20_000);
            for (int k = 0; k < groupSize; k++) valid[g * groupSize + k] = first + k;
            top = Math.max(top, first + groupSize - 1);
        }
        shuffle(valid, rnd);
        int[] broken = valid.clone();
        for (int i = 0; i < n; i++) {
            if (broken[i] == top) {
                broken[i] = top + 10;
                break;
            }
        }
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("hand", valid, "groupSize", groupSize));
        tests.add(Map.of("hand", broken, "groupSize", groupSize));
        return tests;
    }

    static void shuffle(int[] a, Random rnd) {
        for (int i = a.length - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int t = a[i];
            a[i] = a[j];
            a[j] = t;
        }
    }
}
