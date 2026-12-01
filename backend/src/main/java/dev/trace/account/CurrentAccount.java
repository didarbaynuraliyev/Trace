package dev.trace.account;

import dev.trace.common.SignInRequiredException;
import java.util.Optional;

@FunctionalInterface
public interface CurrentAccount {

    Optional<Account> current();

    default Optional<String> id() {
        return current().map(Account::id);
    }

    default String requireId() {
        return id().orElseThrow(SignInRequiredException::new);
    }
}
