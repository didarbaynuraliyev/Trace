package dev.trace.account.dto;

public record AccountResponse(boolean signedIn, String id, String email) {
}
