class Solution {
    public int[] twoSum(int[] numbers, int target) {
        Map<Long, Integer> seen = new HashMap<>();
        for (int i = 0; i < numbers.length; i++) {
            long need = (long) target - numbers[i];
            Integer prev = seen.get(need);
            if (prev != null) {
                return new int[] {prev, i + 1};
            }
            seen.put((long) numbers[i], i + 1);
        }
        return new int[0];
    }
}
