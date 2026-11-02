class Solution {
    public int[] twoSum(int[] numbers, int target) {
        for (int i = 0; i < numbers.length; i++) {
            int lo = i + 1;
            int hi = numbers.length - 1;
            while (lo <= hi) {
                int mid = lo + (hi - lo) / 2;
                int sum = numbers[i] + numbers[mid];
                if (sum == target) {
                    return new int[] {i + 1, mid + 1};
                }
                if (sum < target) {
                    lo = mid + 1;
                } else {
                    hi = mid - 1;
                }
            }
        }
        return new int[0];
    }
}
