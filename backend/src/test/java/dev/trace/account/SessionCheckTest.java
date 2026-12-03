package dev.trace.account;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.trace.common.SessionEndedException;
import java.util.Optional;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class SessionCheckTest {
    private static final SessionCheck SIGNED_IN = new SessionCheck(() -> Optional.of(new Account("ana", "ana@example.com")));
    private static final SessionCheck SIGNED_OUT = new SessionCheck(Optional::empty);

    @Nested
    class Confirm {
        @Test
        void letsAVisitorWhoClaimsNoAccountThrough() {
            assertThatCode(() -> SIGNED_OUT.confirm(null)).doesNotThrowAnyException();
            assertThatCode(() -> SIGNED_IN.confirm(null)).doesNotThrowAnyException();
        }

        @Test
        void letsTheSignedInAccountThrough() {
            assertThatCode(() -> SIGNED_IN.confirm("ana")).doesNotThrowAnyException();
        }

        @Test
        void refusesAClaimWhenTheSessionHasEnded() {
            assertThatThrownBy(() -> SIGNED_OUT.confirm("ana"))
                    .isInstanceOf(SessionEndedException.class)
                    .hasMessage("Your session ended. Sign in again to save this.");
        }

        @Test
        void refusesAClaimForAnotherAccount() {
            assertThatThrownBy(() -> SIGNED_IN.confirm("ben")).isInstanceOf(SessionEndedException.class);
        }

        @Test
        void treatsABlankClaimAsNoClaim() {
            assertThatCode(() -> SIGNED_OUT.confirm(" ")).doesNotThrowAnyException();
        }
    }
}
