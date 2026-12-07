public class Solution {
    public IList<IList<string>> GroupAnagrams(string[] strs) {
        var groups = new Dictionary<string, IList<string>>();
        foreach (string word in strs) {
            int[] count = new int[26];
            foreach (char c in word) {
                count[c - 'a']++;
            }
            var key = new StringBuilder();
            for (int i = 0; i < 26; i++) {
                if (count[i] > 0) {
                    key.Append((char)('a' + i)).Append(count[i]);
                }
            }
            string signature = key.ToString();
            if (!groups.TryGetValue(signature, out IList<string> group)) {
                group = new List<string>();
                groups[signature] = group;
            }
            group.Add(word);
        }
        return groups.Values.ToList();
    }
}
