package dev.trace.common;

public class TooManyRunsException extends RuntimeException {
    public TooManyRunsException(String message) {
        super(message);
    }
}
