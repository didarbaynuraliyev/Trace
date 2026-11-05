class Solution {
    public int singleNumber(int[] nums) {
        Set<Integer> distinct = new HashSet<>();
        long total = 0;
        long distinctTotal = 0;
        for (int num : nums) {
            total += num;
            if (distinct.add(num)) {
                distinctTotal += num;
            }
        }
        return (int) (2 * distinctTotal - total);
    }
}
