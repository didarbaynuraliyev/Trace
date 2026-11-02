class Solution {
    public boolean isSubtree(TreeNode root, TreeNode subRoot) {
        String target = serialize(subRoot);
        return checkAny(root, target);
    }

    private boolean checkAny(TreeNode node, String target) {
        if (node == null) {
            return false;
        }
        if (serialize(node).equals(target)) {
            return true;
        }
        return checkAny(node.left, target) || checkAny(node.right, target);
    }

    private String serialize(TreeNode node) {
        StringBuilder out = new StringBuilder();
        write(node, out);
        return out.toString();
    }

    private void write(TreeNode node, StringBuilder out) {
        if (node == null) {
            out.append(",#");
            return;
        }
        out.append(',').append(node.val);
        write(node.left, out);
        write(node.right, out);
    }
}
