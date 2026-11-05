class Solution {
    public List<List<Integer>> subsetsWithDup(int[] nums) {
        Arrays.sort(nums);
        Set<List<Integer>> seen = new HashSet<>();
        build(nums, 0, new ArrayList<>(), seen);
        return new ArrayList<>(seen);
    }

    private void build(int[] nums, int index, List<Integer> path, Set<List<Integer>> seen) {
        if (index == nums.length) {
            seen.add(new ArrayList<>(path));
            return;
        }
        path.add(nums[index]);
        build(nums, index + 1, path, seen);
        path.remove(path.size() - 1);
        build(nums, index + 1, path, seen);
    }
}
