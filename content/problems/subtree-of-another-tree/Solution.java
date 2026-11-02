class Solution {
    private static final int NULL_MARK = Integer.MIN_VALUE;

    public boolean isSubtree(TreeNode root, TreeNode subRoot) {
        List<Integer> text = new ArrayList<>();
        List<Integer> pattern = new ArrayList<>();
        serialize(root, text);
        serialize(subRoot, pattern);
        return kmpContains(text, pattern);
    }

    private void serialize(TreeNode node, List<Integer> out) {
        if (node == null) {
            out.add(NULL_MARK);
            return;
        }
        out.add(node.val);
        serialize(node.left, out);
        serialize(node.right, out);
    }

    private boolean kmpContains(List<Integer> text, List<Integer> pattern) {
        int m = pattern.size();
        int[] lps = new int[m];
        for (int i = 1, len = 0; i < m; ) {
            if (pattern.get(i).equals(pattern.get(len))) {
                lps[i++] = ++len;
            } else if (len > 0) {
                len = lps[len - 1];
            } else {
                lps[i++] = 0;
            }
        }
        for (int i = 0, j = 0; i < text.size(); ) {
            if (text.get(i).equals(pattern.get(j))) {
                i++;
                j++;
                if (j == m) {
                    return true;
                }
            } else if (j > 0) {
                j = lps[j - 1];
            } else {
                i++;
            }
        }
        return false;
    }
}
