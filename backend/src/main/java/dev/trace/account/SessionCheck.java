package dev.trace.account;

import dev.trace.common.SessionEndedException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class SessionCheck {
    public static final String HEADER = "X-Trace-Account";

    private final CurrentAccount account;

    public void confirm(String claimedAccount) {
        if (claimedAccount == null || claimedAccount.isBlank()) return;
        if (account.id().filter(claimedAccount::equals).isEmpty()) throw new SessionEndedException();
    }
}
