class Checker {
    static String check(Map<String, Object> input, Object expected, Object actual) {
        if (!(actual instanceof String)) {
            return "The answer must be a string";
        }
        String answer = (String) actual;
        if ("".equals(expected)) {
            return answer.isEmpty() ? null : "These words contradict each other, so no alphabet fits them and the answer is \"\"";
        }
        if (answer.isEmpty()) {
            return "An alphabet consistent with these words exists, so the answer can't be \"\"";
        }
        List<String> words = new ArrayList<>();
        for (Object word : (List<?>) input.get("words")) {
            words.add((String) word);
        }
        String problem = coversLetters(words, answer);
        return problem != null ? problem : respectsPairs(words, answer);
    }

    private static String coversLetters(List<String> words, String answer) {
        Set<Character> letters = new HashSet<>();
        for (String word : words) {
            for (char ch : word.toCharArray()) {
                letters.add(ch);
            }
        }
        Set<Character> seen = new HashSet<>();
        for (char ch : answer.toCharArray()) {
            if (!letters.contains(ch)) {
                return "'" + ch + "' does not appear in any word";
            }
            if (!seen.add(ch)) {
                return "'" + ch + "' appears more than once";
            }
        }
        if (seen.size() != letters.size()) {
            return "The answer must contain each of the " + letters.size() + " letters used in the words exactly once";
        }
        return null;
    }

    private static String respectsPairs(List<String> words, String answer) {
        for (int i = 0; i + 1 < words.size(); i++) {
            String a = words.get(i);
            String b = words.get(i + 1);
            int j = 0;
            while (j < a.length() && j < b.length() && a.charAt(j) == b.charAt(j)) {
                j++;
            }
            if (j < a.length() && j < b.length() && answer.indexOf(a.charAt(j)) > answer.indexOf(b.charAt(j))) {
                return "'" + a.charAt(j) + "' must come before '" + b.charAt(j) + "' because \"" + a + "\" is listed before \"" + b + "\"";
            }
        }
        return null;
    }
}
