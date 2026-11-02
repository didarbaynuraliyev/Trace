class Solution {
    public int largestRectangleArea(int[] heights) {
        return bestIn(heights, 0, heights.length - 1);
    }

    private int bestIn(int[] heights, int lo, int hi) {
        if (lo > hi) {
            return 0;
        }
        int minIndex = lo;
        for (int i = lo + 1; i <= hi; i++) {
            if (heights[i] < heights[minIndex]) {
                minIndex = i;
            }
        }
        int across = heights[minIndex] * (hi - lo + 1);
        int leftBest = bestIn(heights, lo, minIndex - 1);
        int rightBest = bestIn(heights, minIndex + 1, hi);
        return Math.max(across, Math.max(leftBest, rightBest));
    }
}
