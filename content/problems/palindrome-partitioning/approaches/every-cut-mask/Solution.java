class Solution {
    public List<List<String>> partition(String s) {
        int n = s.length();
        List<List<String>> result = new ArrayList<>();
        for (int mask = 0; mask < 1 << (n - 1); mask++) {
            List<String> parts = new ArrayList<>();
            int start = 0;
            for (int end = 0; end < n; end++) {
                if (end == n - 1 || (mask >> end & 1) == 1) {
                    parts.add(s.substring(start, end + 1));
                    start = end + 1;
                }
            }
            if (allPalindromes(parts)) {
                result.add(parts);
            }
        }
        return result;
    }

    private boolean allPalindromes(List<String> parts) {
        for (String part : parts) {
            for (int lo = 0, hi = part.length() - 1; lo < hi; lo++, hi--) {
                if (part.charAt(lo) != part.charAt(hi)) {
                    return false;
                }
            }
        }
        return true;
    }
}
