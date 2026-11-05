class Solution {
    private static final int VISITING = 1;
    private static final int DONE = 2;
    private List<List<Integer>> unlocks;
    private int[] state;

    public boolean canFinish(int numCourses, int[][] prerequisites) {
        unlocks = new ArrayList<>();
        for (int i = 0; i < numCourses; i++) {
            unlocks.add(new ArrayList<>());
        }
        for (int[] p : prerequisites) {
            unlocks.get(p[1]).add(p[0]);
        }
        state = new int[numCourses];
        for (int course = 0; course < numCourses; course++) {
            if (hasCycle(course)) {
                return false;
            }
        }
        return true;
    }

    private boolean hasCycle(int course) {
        if (state[course] == VISITING) {
            return true;
        }
        if (state[course] == DONE) {
            return false;
        }
        state[course] = VISITING;
        for (int next : unlocks.get(course)) {
            if (hasCycle(next)) {
                return true;
            }
        }
        state[course] = DONE;
        return false;
    }
}
