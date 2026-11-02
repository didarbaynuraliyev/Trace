class LRUCache {
    private final int capacity;
    private final Map<Integer, Integer> values = new HashMap<>();
    private final List<Integer> order = new ArrayList<>();

    public LRUCache(int capacity) {
        this.capacity = capacity;
    }

    public int get(int key) {
        Integer value = values.get(key);
        if (value == null) {
            return -1;
        }
        order.remove(Integer.valueOf(key));
        order.add(key);
        return value;
    }

    public void put(int key, int value) {
        if (values.containsKey(key)) {
            values.put(key, value);
            order.remove(Integer.valueOf(key));
            order.add(key);
            return;
        }
        if (values.size() == capacity) {
            int oldest = order.remove(0);
            values.remove(oldest);
        }
        values.put(key, value);
        order.add(key);
    }
}
