package dev.trace.judge;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.trace.TestHome;
import dev.trace.common.LanguageNotSupportedException;
import dev.trace.config.RunnerMode;
import dev.trace.content.Language;
import java.nio.file.Path;
import java.time.Duration;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class LocalRunnerClientTest {
    private final LocalRunnerClient local = new LocalRunnerClient(TestHome.properties(TestHome.withNoProblems(), RunnerMode.LOCAL));

    @Nested
    class Execute {
        @Test
        void refusesEveryLanguageButJavaBeforeRunningAnything() {
            for (Language language : new Language[] {Language.PYTHON, Language.CSHARP, Language.TYPESCRIPT}) {
                assertThatThrownBy(() -> local.execute("judge", Path.of("job"), Duration.ofSeconds(1), language))
                        .isInstanceOf(LanguageNotSupportedException.class)
                        .hasMessageContaining("only Java")
                        .hasMessageContaining(language.label());
            }
        }
    }
}
