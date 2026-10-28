class Solution {
    public int leastInterval(char[] tasks, int n) {
        int[] count = new int[26];
        for (char task : tasks) {
            count[task - 'A']++;
        }
        int maxCount = 0;
        for (int c : count) {
            maxCount = Math.max(maxCount, c);
        }
        int tiedForMax = 0;
        for (int c : count) {
            if (c == maxCount) {
                tiedForMax++;
            }
        }
        int frameLength = (maxCount - 1) * (n + 1) + tiedForMax;
        return Math.max(frameLength, tasks.length);
    }
}
