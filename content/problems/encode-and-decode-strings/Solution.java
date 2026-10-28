class Solution {
    public String encode(List<String> strs) {
        StringBuilder out = new StringBuilder();
        for (String word : strs) {
            out.append(word.length()).append('#').append(word);
        }
        return out.toString();
    }

    public List<String> decode(String encoded) {
        List<String> strs = new ArrayList<>();
        int i = 0;
        while (i < encoded.length()) {
            int hash = encoded.indexOf('#', i);
            int length = Integer.parseInt(encoded.substring(i, hash));
            int start = hash + 1;
            strs.add(encoded.substring(start, start + length));
            i = start + length;
        }
        return strs;
    }
}
