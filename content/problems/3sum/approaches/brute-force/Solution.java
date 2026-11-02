class Solution {
    public List<List<Integer>> threeSum(int[] nums) {
        Set<List<Integer>> found = new LinkedHashSet<>();
        int n = nums.length;
        for (int i = 0; i < n - 2; i++) {
            for (int j = i + 1; j < n - 1; j++) {
                for (int k = j + 1; k < n; k++) {
                    if (nums[i] + nums[j] + nums[k] == 0) {
                        int[] triple = {nums[i], nums[j], nums[k]};
                        Arrays.sort(triple);
                        found.add(List.of(triple[0], triple[1], triple[2]));
                    }
                }
            }
        }
        return new ArrayList<>(found);
    }
}
