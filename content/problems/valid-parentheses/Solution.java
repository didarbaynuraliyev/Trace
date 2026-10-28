class Solution {
    public boolean isValid(String s) {
        Map<Character, Character> openerOf = Map.of(')', '(', ']', '[', '}', '{');
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (!openerOf.containsKey(c)) {
                stack.push(c);
            } else if (stack.isEmpty() || !stack.pop().equals(openerOf.get(c))) {
                return false;
            }
        }
        return stack.isEmpty();
    }
}
