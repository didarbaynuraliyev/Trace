package dev.trace.runner;

public class UserCodeException extends RunnerException {
    private final Integer line;

    public UserCodeException(String message, Integer line) {
        super(message);
        this.line = line;
    }

    public Integer line() {
        return line;
    }
}
