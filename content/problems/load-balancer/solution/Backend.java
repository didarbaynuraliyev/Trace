public record Backend(String id, int weight) {

    public Backend {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("A backend needs an id");
        if (weight < 1) throw new IllegalArgumentException("Weight must be at least 1, got " + weight);
    }

    public Backend(String id) {
        this(id, 1);
    }
}
