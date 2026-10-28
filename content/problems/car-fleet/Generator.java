class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int target = 1_000_000;
        int n = 300_000;
        int[] position = distinctPositions(rnd, n, target);
        int[] steady = new int[n];
        Arrays.fill(steady, 7);
        int[] slowerBehind = new int[n];
        int[] mixed = new int[n];
        for (int i = 0; i < n; i++) {
            slowerBehind[i] = 1 + position[i] / 1000;
            mixed[i] = 1 + rnd.nextInt(1_000_000);
        }
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("target", target, "position", position, "speed", steady));
        tests.add(Map.of("target", target, "position", position, "speed", slowerBehind));
        tests.add(Map.of("target", target, "position", position, "speed", mixed));
        return tests;
    }

    private static int[] distinctPositions(Random rnd, int n, int target) {
        int[] all = new int[target];
        for (int k = 0; k < target; k++) {
            all[k] = k;
        }
        for (int k = 0; k < n; k++) {
            int j = k + rnd.nextInt(target - k);
            int swap = all[k];
            all[k] = all[j];
            all[j] = swap;
        }
        return Arrays.copyOf(all, n);
    }
}
