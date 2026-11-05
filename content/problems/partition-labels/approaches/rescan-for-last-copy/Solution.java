class Solution {
    public List<Integer> partitionLabels(String s) {
        List<Integer> sizes = new ArrayList<>();
        int start = 0;
        while (start < s.length()) {
            int end = start;
            for (int i = start; i <= end; i++) {
                for (int j = end + 1; j < s.length(); j++) {
                    if (s.charAt(j) == s.charAt(i)) {
                        end = j;
                    }
                }
            }
            sizes.add(end - start + 1);
            start = end + 1;
        }
        return sizes;
    }
}
