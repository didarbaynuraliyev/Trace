class Generator {
    private static final int WIDE = 1_000_000;
    private static final int DEEP = 100_000;

    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("root", comb(rnd, WIDE, true)));
        tests.add(Map.of("root", comb(rnd, WIDE, false)));
        tests.add(Map.of("root", chain(rnd, DEEP)));
        return tests;
    }

    private static List<Integer> comb(Random rnd, int n, boolean spineLeft) {
        Tree tree = new Tree(n, rnd);
        int depth = 31 - Integer.numberOfLeadingZeros(2 * n / 3 + 1);
        int top = tree.perfect(depth);
        int height = depth;
        while (tree.size + 1 + height <= n) {
            int side = tree.straight(height, !spineLeft);
            int parent = tree.add();
            tree.attach(parent, top, spineLeft);
            tree.attach(parent, side, !spineLeft);
            top = parent;
            height++;
        }
        return tree.levelOrder(top);
    }

    private static List<Integer> chain(Random rnd, int n) {
        Tree tree = new Tree(n, rnd);
        int top = -1;
        for (int k = 0; k < n; k++) {
            int node = tree.add();
            tree.attach(node, top, rnd.nextBoolean());
            top = node;
        }
        return tree.levelOrder(top);
    }

    private static final class Tree {
        private final int[] left;
        private final int[] right;
        private final int[] val;
        private final Random rnd;
        private int size;

        Tree(int capacity, Random rnd) {
            left = new int[capacity];
            right = new int[capacity];
            val = new int[capacity];
            this.rnd = rnd;
        }

        int add() {
            val[size] = rnd.nextInt(20_001) - 10_000;
            left[size] = -1;
            right[size] = -1;
            return size++;
        }

        void attach(int parent, int child, boolean onLeft) {
            if (onLeft) left[parent] = child;
            else right[parent] = child;
        }

        int perfect(int depth) {
            if (depth == 0) return -1;
            int node = add();
            attach(node, perfect(depth - 1), true);
            attach(node, perfect(depth - 1), false);
            return node;
        }

        int straight(int length, boolean onLeft) {
            int top = -1;
            for (int k = 0; k < length; k++) {
                int node = add();
                attach(node, top, onLeft);
                top = node;
            }
            return top;
        }

        List<Integer> levelOrder(int root) {
            List<Integer> out = new ArrayList<>();
            int[] queue = new int[2 * size + 1];
            int head = 0;
            int tail = 0;
            queue[tail++] = root;
            while (head < tail) {
                int node = queue[head++];
                out.add(node < 0 ? null : val[node]);
                if (node < 0) continue;
                queue[tail++] = left[node];
                queue[tail++] = right[node];
            }
            while (out.get(out.size() - 1) == null) out.remove(out.size() - 1);
            return out;
        }
    }
}
