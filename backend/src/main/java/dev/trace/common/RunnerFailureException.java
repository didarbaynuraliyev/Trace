package dev.trace.common;

public class RunnerFailureException extends RuntimeException {
    public RunnerFailureException(String message) {
        super(message);
    }

    public RunnerFailureException(String message, Throwable cause) {
        super(message, cause);
    }
}
