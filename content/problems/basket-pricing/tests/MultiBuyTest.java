import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Multi-buy offers")
class MultiBuyTest {
    private static final Sku APPLE = new Sku("APPLE");

    @Test
    @DisplayName("buy 2, get 1 free: one free item for every full group of three")
    void buyTwoGetOneFree() {
        MultiBuy offer = new MultiBuy(APPLE, 2);

        assertEquals(List.of(0, 0, 0, 1, 1, 1, 2), freeFor(offer, 6));
    }

    @Test
    @DisplayName("buy 1, get 1 free: every second item is free")
    void buyOneGetOneFree() {
        MultiBuy offer = new MultiBuy(APPLE, 1);

        assertEquals(List.of(0, 0, 1, 1, 2), freeFor(offer, 4));
    }

    private static List<Integer> freeFor(MultiBuy offer, int upTo) {
        return IntStream.rangeClosed(0, upTo).map(offer::freeItems).boxed().toList();
    }
}
