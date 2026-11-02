class Solution {
    public int missingNumber(int[] nums) {
        Set<Integer> seen = new HashSet<>();
        for (int value : nums) {
            seen.add(value);
        }
        for (int candidate = 0; candidate <= nums.length; candidate++) {
            if (!seen.contains(candidate)) {
                return candidate;
            }
        }
        return -1;
    }
}
