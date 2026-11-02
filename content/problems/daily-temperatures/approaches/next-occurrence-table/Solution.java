class Solution {
    public int[] dailyTemperatures(int[] temperatures) {
        int n = temperatures.length;
        int[] answer = new int[n];
        int[] next = new int[101];
        Arrays.fill(next, Integer.MAX_VALUE);
        for (int day = n - 1; day >= 0; day--) {
            int warmer = Integer.MAX_VALUE;
            for (int t = temperatures[day] + 1; t <= 100; t++) {
                warmer = Math.min(warmer, next[t]);
            }
            if (warmer != Integer.MAX_VALUE) {
                answer[day] = warmer - day;
            }
            next[temperatures[day]] = day;
        }
        return answer;
    }
}
