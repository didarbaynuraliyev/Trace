class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 300_000;
        return List.of(
                Map.of("nums", build(n, n, n - 1, rnd)),
                Map.of("nums", build(n, 1, 0, rnd)));
    }

    private static int[] build(int n, int duplicate, int first, Random rnd) {
        int[] others = new int[n - 1];
        int k = 0;
        for (int value = 1; value <= n; value++) {
            if (value != duplicate) others[k++] = value;
        }
        for (int i = others.length - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int swap = others[i];
            others[i] = others[j];
            others[j] = swap;
        }
        int[] nums = new int[n + 1];
        k = 0;
        for (int i = 0; i <= n; i++) {
            nums[i] = i == first || i == first + 1 ? duplicate : others[k++];
        }
        return nums;
    }
}
