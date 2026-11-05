class Solution {
    public boolean isNStraightHand(int[] hand, int groupSize) {
        if (hand.length % groupSize != 0) {
            return false;
        }
        List<Integer> cards = new ArrayList<>();
        for (int card : hand) {
            cards.add(card);
        }
        while (!cards.isEmpty()) {
            int first = Collections.min(cards);
            for (int card = first; card < first + groupSize; card++) {
                if (!cards.remove(Integer.valueOf(card))) {
                    return false;
                }
            }
        }
        return true;
    }
}
