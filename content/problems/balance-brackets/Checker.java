class Checker {
    static String check(Map<String, Object> input, Object expected, Object actual) {
        if (!(actual instanceof String answer)) {
            return "Return a string";
        }
        String text = (String) input.get("text");
        String notDeletion = deletedOnlyBrackets(text, answer);
        if (notDeletion != null) {
            return notDeletion;
        }
        String broken = firstImbalance(answer);
        if (broken != null) {
            return broken;
        }
        int shortest = ((String) expected).length();
        if (answer.length() != shortest) {
            return "The answer is balanced but deletes " + (text.length() - answer.length())
                    + " brackets, while " + (text.length() - shortest) + " deletions are enough";
        }
        return null;
    }

    private static String deletedOnlyBrackets(String text, String answer) {
        int matched = 0;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (matched < answer.length() && answer.charAt(matched) == c) {
                matched++;
            } else if (c != '(' && c != ')') {
                return "The letter '" + c + "' at index " + i + " of the input is missing or out of place: only brackets may be deleted";
            }
        }
        if (matched < answer.length()) {
            return "The answer is not the input with some brackets deleted: its character at index " + matched + " has no place in the input";
        }
        return null;
    }

    private static String firstImbalance(String answer) {
        int open = 0;
        for (int i = 0; i < answer.length(); i++) {
            char c = answer.charAt(i);
            if (c == '(') {
                open++;
            } else if (c == ')' && --open < 0) {
                return "The ')' at index " + i + " of the answer has no '(' before it to close";
            }
        }
        return open == 0 ? null : open + " '(' in the answer " + (open == 1 ? "is" : "are") + " never closed";
    }
}
