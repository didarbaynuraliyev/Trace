class Solution {
    public List<List<Integer>> permute(int[] nums) {
        List<List<Integer>> result = new ArrayList<>();
        result.add(new ArrayList<>());
        for (int num : nums) {
            List<List<Integer>> next = new ArrayList<>();
            for (List<Integer> partial : result) {
                for (int pos = 0; pos <= partial.size(); pos++) {
                    List<Integer> grown = new ArrayList<>(partial);
                    grown.add(pos, num);
                    next.add(grown);
                }
            }
            result = next;
        }
        return result;
    }
}
