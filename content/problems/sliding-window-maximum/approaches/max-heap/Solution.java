class Solution {
    public int[] maxSlidingWindow(int[] nums, int k) {
        int[] result = new int[nums.length - k + 1];
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(b[0], a[0]));
        for (int right = 0; right < nums.length; right++) {
            heap.offer(new int[] {nums[right], right});
            while (heap.peek()[1] <= right - k) {
                heap.poll();
            }
            if (right >= k - 1) {
                result[right - k + 1] = heap.peek()[0];
            }
        }
        return result;
    }
}
