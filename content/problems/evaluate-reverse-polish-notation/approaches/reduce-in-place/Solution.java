class Solution {
    public int evalRPN(String[] tokens) {
        List<String> list = new ArrayList<>(Arrays.asList(tokens));
        while (list.size() > 1) {
            for (int i = 0; i < list.size(); i++) {
                String token = list.get(i);
                if (token.length() == 1 && "+-*/".contains(token)) {
                    int left = Integer.parseInt(list.get(i - 2));
                    int right = Integer.parseInt(list.get(i - 1));
                    int value = switch (token) {
                        case "+" -> left + right;
                        case "-" -> left - right;
                        case "*" -> left * right;
                        default -> left / right;
                    };
                    list.set(i - 2, String.valueOf(value));
                    list.remove(i);
                    list.remove(i - 1);
                    break;
                }
            }
        }
        return Integer.parseInt(list.get(0));
    }
}
