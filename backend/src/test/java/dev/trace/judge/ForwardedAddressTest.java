package dev.trace.judge;

import static org.assertj.core.api.Assertions.assertThat;

import dev.trace.TestHome;
import java.nio.file.Path;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ForwardedAddressTest {
    private static final Path HOME = TestHome.withNoProblems();
    private static final int REACHED_THE_JUDGE = 404;
    private static final int LIMITED = 429;

    @LocalServerPort
    private int port;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("trace.home", HOME::toString);
        registry.add("trace.runner.mode", () -> "local");
        registry.add("trace.runner.runs-per-minute", () -> "1");
    }

    @Nested
    class PreHandle {
        @Test
        void givesEachVisitorBehindATrustedProxyTheirOwnLimit() throws Exception {
            ForwardedCaller proxy = new ForwardedCaller(port);

            assertThat(proxy.traceFrom("203.0.113.7")).isEqualTo(REACHED_THE_JUDGE);
            assertThat(proxy.traceFrom("203.0.113.7")).isEqualTo(LIMITED);
            assertThat(proxy.traceFrom("203.0.113.8")).isEqualTo(REACHED_THE_JUDGE);
        }
    }
}
