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
class UntrustedForwardedAddressTest {
    private static final Path HOME = TestHome.withNoProblems();
    private static final String NOT_THIS_CALLER = "192.0.2.1/32";
    private static final int REACHED_THE_JUDGE = 404;
    private static final int LIMITED = 429;

    @LocalServerPort
    private int port;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("trace.home", HOME::toString);
        registry.add("trace.runner.mode", () -> "local");
        registry.add("trace.runner.runs-per-minute", () -> "1");
        registry.add("server.tomcat.remoteip.internal-proxies", () -> NOT_THIS_CALLER);
    }

    @Nested
    class PreHandle {
        @Test
        void ignoresForwardedAddressesFromACallerThatIsNotATrustedProxy() throws Exception {
            ForwardedCaller direct = new ForwardedCaller(port);

            assertThat(direct.traceFrom("203.0.113.7")).isEqualTo(REACHED_THE_JUDGE);
            assertThat(direct.traceFrom("203.0.113.8")).isEqualTo(LIMITED);
        }
    }
}
