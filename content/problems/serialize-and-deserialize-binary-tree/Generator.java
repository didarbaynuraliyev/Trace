class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("root", randomTree(100_000, rnd)));
        tests.add(Map.of("root", chain(100_000, rnd)));
        return tests;
    }

    private static TreeNode randomTree(int n, Random rnd) {
        TreeNode root = new TreeNode(value(rnd));
        List<TreeNode> owners = new ArrayList<>(List.of(root, root));
        List<Boolean> sides = new ArrayList<>(List.of(true, false));
        for (int i = 1; i < n; i++) {
            int pick = rnd.nextInt(owners.size());
            TreeNode parent = owners.get(pick);
            boolean left = sides.get(pick);
            int last = owners.size() - 1;
            owners.set(pick, owners.get(last));
            sides.set(pick, sides.get(last));
            owners.remove(last);
            sides.remove(last);
            TreeNode node = new TreeNode(value(rnd));
            if (left) parent.left = node;
            else parent.right = node;
            owners.add(node);
            sides.add(true);
            owners.add(node);
            sides.add(false);
        }
        return root;
    }

    private static TreeNode chain(int n, Random rnd) {
        TreeNode root = new TreeNode(value(rnd));
        TreeNode tail = root;
        for (int i = 1; i < n; i++) {
            tail.left = new TreeNode(value(rnd));
            tail = tail.left;
        }
        return root;
    }

    private static int value(Random rnd) {
        return rnd.nextInt(2001) - 1000;
    }
}
