package dev.trace.common;

public class LanguageNotOfferedException extends RuntimeException {

    public LanguageNotOfferedException(String language) {
        super("This problem is not available in " + language + " yet.");
    }
}
