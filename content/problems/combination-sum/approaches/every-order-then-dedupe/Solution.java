class Solution {
    public List<List<Integer>> combinationSum(int[] candidates, int target) {
        List<List<Integer>> result = new ArrayList<>();
        search(candidates, target, new ArrayList<>(), new HashSet<>(), result);
        return result;
    }

    private void search(int[] candidates, int remaining, List<Integer> path, Set<List<Integer>> seen, List<List<Integer>> result) {
        if (remaining == 0) {
            List<Integer> combination = new ArrayList<>(path);
            Collections.sort(combination);
            if (seen.add(combination)) {
                result.add(combination);
            }
            return;
        }
        for (int candidate : candidates) {
            if (candidate > remaining) {
                continue;
            }
            path.add(candidate);
            search(candidates, remaining - candidate, path, seen, result);
            path.remove(path.size() - 1);
        }
    }
}
