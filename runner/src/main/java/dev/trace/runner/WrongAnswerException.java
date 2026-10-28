package dev.trace.runner;

public class WrongAnswerException extends RunnerException {
    public WrongAnswerException(String message) {
        super(message);
    }
}
