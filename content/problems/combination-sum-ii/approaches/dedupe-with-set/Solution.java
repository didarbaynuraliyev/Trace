class Solution {
    public List<List<Integer>> combinationSum2(int[] candidates, int target) {
        Arrays.sort(candidates);
        Set<List<Integer>> seen = new HashSet<>();
        backtrack(candidates, target, 0, new ArrayList<>(), seen);
        return new ArrayList<>(seen);
    }

    private void backtrack(int[] candidates, int remaining, int start, List<Integer> path, Set<List<Integer>> seen) {
        if (remaining == 0) {
            seen.add(new ArrayList<>(path));
            return;
        }
        for (int i = start; i < candidates.length; i++) {
            if (candidates[i] > remaining) {
                break;
            }
            path.add(candidates[i]);
            backtrack(candidates, remaining - candidates[i], i + 1, path, seen);
            path.remove(path.size() - 1);
        }
    }
}
