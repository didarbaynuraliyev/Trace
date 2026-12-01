package dev.trace.account;

import dev.trace.account.dto.AccountResponse;

final class AccountMapper {

    private AccountMapper() {
    }

    static AccountResponse signedIn(Account account) {
        return new AccountResponse(true, account.id(), account.email());
    }

    static AccountResponse signedOut() {
        return new AccountResponse(false, null, null);
    }
}
