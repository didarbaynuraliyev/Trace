class Solution {
    public boolean canFinish(int numCourses, int[][] prerequisites) {
        boolean[] taken = new boolean[numCourses];
        boolean[] waiting = new boolean[numCourses];
        for (int round = 0; round < numCourses; round++) {
            Arrays.fill(waiting, false);
            for (int[] p : prerequisites) {
                if (!taken[p[1]]) {
                    waiting[p[0]] = true;
                }
            }
            int free = -1;
            for (int course = 0; course < numCourses; course++) {
                if (!taken[course] && !waiting[course]) {
                    free = course;
                    break;
                }
            }
            if (free == -1) {
                return false;
            }
            taken[free] = true;
        }
        return true;
    }
}
