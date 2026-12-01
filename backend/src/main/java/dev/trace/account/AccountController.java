package dev.trace.account;

import dev.trace.account.dto.AccountResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class AccountController {
    private final CurrentAccount currentAccount;

    @GetMapping("/api/me")
    public AccountResponse me() {
        return currentAccount.current().map(AccountMapper::signedIn).orElseGet(AccountMapper::signedOut);
    }
}
