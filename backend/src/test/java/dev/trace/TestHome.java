package dev.trace;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;

public final class TestHome {

    private TestHome() {
    }

    public static Path withNoProblems() {
        try {
            Path home = Files.createTempDirectory("trace-test");
            Path content = Files.createDirectories(home.resolve("content"));
            Files.writeString(content.resolve("roadmap.json"), "{\"categories\":[]}");
            return home;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
