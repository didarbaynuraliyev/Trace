class Solution {
    public int[] topKFrequent(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int num : nums) {
            count.merge(num, 1, Integer::sum);
        }
        List<Integer> distinct = new ArrayList<>(count.keySet());
        distinct.sort((a, b) -> Integer.compare(count.get(b), count.get(a)));
        int[] result = new int[k];
        for (int i = 0; i < k; i++) {
            result[i] = distinct.get(i);
        }
        return result;
    }
}
