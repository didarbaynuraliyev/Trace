public class Solution {
    public int LongestConsecutive(int[] nums) {
        var values = new HashSet<int>(nums);
        int longest = 0;
        foreach (int num in values) {
            if (values.Contains(num - 1)) {
                continue;
            }
            int length = 1;
            while (values.Contains(num + length)) {
                length++;
            }
            longest = Math.Max(longest, length);
        }
        return longest;
    }
}
