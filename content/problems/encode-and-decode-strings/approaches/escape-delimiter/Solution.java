class Solution {
    public String encode(List<String> strs) {
        StringBuilder out = new StringBuilder();
        for (String word : strs) {
            out.append(word.replace("#", "##")).append("#|");
        }
        return out.toString();
    }

    public List<String> decode(String encoded) {
        List<String> strs = new ArrayList<>();
        StringBuilder word = new StringBuilder();
        int i = 0;
        while (i < encoded.length()) {
            char c = encoded.charAt(i);
            if (c != '#') {
                word.append(c);
                i++;
            } else if (encoded.charAt(i + 1) == '#') {
                word.append('#');
                i += 2;
            } else {
                strs.add(word.toString());
                word.setLength(0);
                i += 2;
            }
        }
        return strs;
    }
}
