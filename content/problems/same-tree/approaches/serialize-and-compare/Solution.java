class Solution {
    public boolean isSameTree(TreeNode p, TreeNode q) {
        StringBuilder sp = new StringBuilder();
        StringBuilder sq = new StringBuilder();
        serialize(p, sp);
        serialize(q, sq);
        return sp.toString().equals(sq.toString());
    }

    private void serialize(TreeNode node, StringBuilder out) {
        if (node == null) {
            out.append("#,");
            return;
        }
        out.append(node.val).append(',');
        serialize(node.left, out);
        serialize(node.right, out);
    }
}
