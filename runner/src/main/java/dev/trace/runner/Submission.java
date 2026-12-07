package dev.trace.runner;

import java.util.Map;

interface Submission extends AutoCloseable {
    Execution.Outcome run(Map<String, Object> input, long limitMs) throws Exception;

    @Override
    void close();

    record Opened(Submission submission, Map<String, Object> failure) {
        static Opened ready(Submission submission) {
            return new Opened(submission, null);
        }

        static Opened failed(Map<String, Object> failure) {
            return new Opened(null, failure);
        }
    }
}
