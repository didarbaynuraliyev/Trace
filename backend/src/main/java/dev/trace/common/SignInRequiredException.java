package dev.trace.common;

public class SignInRequiredException extends RuntimeException {

    public SignInRequiredException() {
        super("Sign in to save your progress");
    }
}
