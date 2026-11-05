class Solution {
    public boolean checkValidString(String s) {
        Deque<Integer> opens = new ArrayDeque<>();
        Deque<Integer> stars = new ArrayDeque<>();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '(') {
                opens.push(i);
            } else if (c == '*') {
                stars.push(i);
            } else if (!opens.isEmpty()) {
                opens.pop();
            } else if (!stars.isEmpty()) {
                stars.pop();
            } else {
                return false;
            }
        }
        while (!opens.isEmpty() && !stars.isEmpty()) {
            if (opens.pop() > stars.pop()) {
                return false;
            }
        }
        return opens.isEmpty();
    }
}
