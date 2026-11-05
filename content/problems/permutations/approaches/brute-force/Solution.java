class Solution {
    public List<List<Integer>> permute(int[] nums) {
        List<List<Integer>> result = new ArrayList<>();
        fill(nums, new int[nums.length], 0, result);
        return result;
    }

    private void fill(int[] nums, int[] picks, int pos, List<List<Integer>> result) {
        if (pos == nums.length) {
            if (allDifferent(picks)) {
                List<Integer> ordering = new ArrayList<>();
                for (int i : picks) {
                    ordering.add(nums[i]);
                }
                result.add(ordering);
            }
            return;
        }
        for (int i = 0; i < nums.length; i++) {
            picks[pos] = i;
            fill(nums, picks, pos + 1, result);
        }
    }

    private boolean allDifferent(int[] picks) {
        boolean[] seen = new boolean[picks.length];
        for (int i : picks) {
            if (seen[i]) {
                return false;
            }
            seen[i] = true;
        }
        return true;
    }
}
