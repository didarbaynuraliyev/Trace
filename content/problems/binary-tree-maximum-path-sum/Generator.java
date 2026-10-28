class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("root", chain(100_000, false, rnd)));
        tests.add(Map.of("root", chain(100_000, true, rnd)));
        return tests;
    }

    private static TreeNode chain(int n, boolean zigzag, Random rnd) {
        TreeNode root = new TreeNode(rnd.nextInt(2001) - 1000);
        TreeNode tail = root;
        for (int i = 1; i < n; i++) {
            TreeNode node = new TreeNode(rnd.nextInt(2001) - 1000);
            if (zigzag && i % 2 == 0) tail.right = node;
            else tail.left = node;
            tail = node;
        }
        return root;
    }
}
