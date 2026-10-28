class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("root", chain(100_000, false, rnd)));
        tests.add(Map.of("root", chain(100_000, true, rnd)));
        return tests;
    }

    private static TreeNode chain(int n, boolean zigzag, Random rnd) {
        int[] values = new int[n];
        for (int i = 0; i < n; i++) values[i] = -10_000 + rnd.nextInt(20_001);
        Arrays.sort(values);
        TreeNode root = new TreeNode(values[0]);
        TreeNode tail = root;
        for (int i = 1; i < n; i++) {
            TreeNode node = new TreeNode(values[i]);
            if (zigzag && i % 2 == 0) tail.right = node;
            else tail.left = node;
            tail = node;
        }
        return root;
    }
}
