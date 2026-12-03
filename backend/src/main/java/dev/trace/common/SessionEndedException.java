package dev.trace.common;

public class SessionEndedException extends RuntimeException {

    public SessionEndedException() {
        super("Your session ended. Sign in again to save this.");
    }
}
