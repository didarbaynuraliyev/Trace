package dev.trace.judge;

import dev.trace.content.Language;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;

public interface RunnerClient {

    String name();

    List<Language> languages();

    boolean isAvailable(Language language);

    String execute(String command, Path job, Duration timeout, Language language);
}
