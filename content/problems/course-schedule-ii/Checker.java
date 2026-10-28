class Checker {
    static String check(Map<String, Object> input, Object expected, Object actual) {
        if (!(actual instanceof List<?> answer)) {
            return "Return an array of course numbers";
        }
        if (((List<?>) expected).isEmpty()) {
            return answer.isEmpty() ? null : "The prerequisites contain a cycle, so no order exists and the answer must be an empty array";
        }
        int n = ((Number) input.get("numCourses")).intValue();
        if (answer.size() != n) {
            return "The order must list all " + n + " courses exactly once, but it has " + answer.size() + " entries";
        }
        int[] position = new int[n];
        Arrays.fill(position, -1);
        for (int i = 0; i < n; i++) {
            int course = ((Number) answer.get(i)).intValue();
            if (course < 0 || course >= n) {
                return "Course " + course + " does not exist";
            }
            if (position[course] >= 0) {
                return "Course " + course + " appears more than once";
            }
            position[course] = i;
        }
        return firstBrokenPrerequisite(input, position);
    }

    private static String firstBrokenPrerequisite(Map<String, Object> input, int[] position) {
        for (Object item : (List<?>) input.get("prerequisites")) {
            List<?> pair = (List<?>) item;
            int course = ((Number) pair.get(0)).intValue();
            int before = ((Number) pair.get(1)).intValue();
            if (position[before] > position[course]) {
                return "Course " + course + " is taken before its prerequisite " + before;
            }
        }
        return null;
    }
}
