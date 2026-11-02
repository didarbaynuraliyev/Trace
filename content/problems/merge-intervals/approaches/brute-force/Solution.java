class Solution {
    public int[][] merge(int[][] intervals) {
        List<int[]> groups = new ArrayList<>();
        for (int[] interval : intervals) {
            groups.add(new int[] {interval[0], interval[1]});
        }
        boolean changed = true;
        while (changed) {
            changed = mergeOnePair(groups);
        }
        groups.sort((a, b) -> Integer.compare(a[0], b[0]));
        return groups.toArray(new int[0][]);
    }

    private boolean mergeOnePair(List<int[]> groups) {
        for (int i = 0; i < groups.size(); i++) {
            for (int j = i + 1; j < groups.size(); j++) {
                int[] a = groups.get(i);
                int[] b = groups.get(j);
                if (a[0] <= b[1] && b[0] <= a[1]) {
                    a[0] = Math.min(a[0], b[0]);
                    a[1] = Math.max(a[1], b[1]);
                    groups.remove(j);
                    return true;
                }
            }
        }
        return false;
    }
}
