package dev.trace.runner;

import java.io.IOException;
import java.nio.file.Path;
import java.util.Map;

interface Toolchain {
    ProcessBuilder harness(Path job) throws IOException;

    ProcessBuilder projects(Path job, String config) throws IOException;

    Map<String, Object> limits();
}
