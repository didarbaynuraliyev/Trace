package dev.trace.account;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.trace.TestHome;
import jakarta.servlet.http.Cookie;
import java.net.URLDecoder;
import java.nio.file.Path;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.util.MultiValueMap;
import org.springframework.web.util.UriComponentsBuilder;

@SpringBootTest
@AutoConfigureMockMvc
class SignInFlowTest {
    private static final FakeAccounts ACCOUNTS = FakeAccounts.start();
    private static final Path HOME = TestHome.withOlderDatabase();
    private static final String BASE = "/practice";
    private static final String PROGRESS = "/api/problems/two-sum/progress";

    @Autowired
    private MockMvc mvc;

    @DynamicPropertySource
    static void accounts(DynamicPropertyRegistry registry) {
        registry.add("trace.accounts.issuer", ACCOUNTS::issuer);
        registry.add("trace.accounts.client-secret", () -> FakeAccounts.SECRET);
        registry.add("trace.home", HOME::toString);
        registry.add("trace.runner.mode", () -> "local");
    }

    @AfterAll
    static void stop() {
        ACCOUNTS.close();
    }

    private static MockHttpServletRequestBuilder get(String path) {
        return MockMvcRequestBuilders.get(BASE + path).contextPath(BASE);
    }

    private static MockHttpServletRequestBuilder post(String path) {
        return MockMvcRequestBuilders.post(BASE + path).contextPath(BASE);
    }

    private static MockHttpServletRequestBuilder put(String path) {
        return MockMvcRequestBuilders.put(BASE + path).contextPath(BASE);
    }

    private static String param(MultiValueMap<String, String> query, String name) {
        return URLDecoder.decode(query.getFirst(name), UTF_8);
    }

    private MvcResult startSignIn() throws Exception {
        return mvc.perform(get("/oauth2/authorization/accounts")).andExpect(status().is3xxRedirection()).andReturn();
    }

    private MvcResult finishSignIn(MvcResult start, String subject) throws Exception {
        MultiValueMap<String, String> query = UriComponentsBuilder.fromUriString(start.getResponse().getRedirectedUrl()).build().getQueryParams();
        String code = ACCOUNTS.approve(param(query, "nonce"), param(query, "code_challenge"), subject, subject + "@example.com");
        return mvc.perform(get("/login/oauth2/code/accounts")
                        .param("code", code)
                        .param("state", param(query, "state"))
                        .session((MockHttpSession) start.getRequest().getSession()))
                .andReturn();
    }

    private MockHttpSession signIn(String subject) throws Exception {
        MvcResult callback = finishSignIn(startSignIn(), subject);
        assertThat(callback.getResponse().getRedirectedUrl()).isEqualTo(BASE + "/");
        return (MockHttpSession) callback.getRequest().getSession();
    }

    private Cookie csrfCookie(MockHttpSession session) throws Exception {
        MvcResult me = mvc.perform(get("/api/me").session(session)).andReturn();
        Cookie cookie = me.getResponse().getCookie(SecurityConfig.CSRF_COOKIE);
        assertThat(cookie).isNotNull();
        return cookie;
    }

    @Nested
    class SigningIn {
        @Test
        void sendsTheCodeFlowWithPkceToAccounts() throws Exception {
            String location = startSignIn().getResponse().getRedirectedUrl();
            MultiValueMap<String, String> query = UriComponentsBuilder.fromUriString(location).build().getQueryParams();

            assertThat(location).startsWith(ACCOUNTS.issuer() + "/protocol/openid-connect/auth?");
            assertThat(query.getFirst("client_id")).isEqualTo("trace");
            assertThat(query.getFirst("code_challenge_method")).isEqualTo("S256");
            assertThat(param(query, "scope")).isEqualTo("openid email");
            assertThat(param(query, "redirect_uri")).isEqualTo("http://localhost/practice/login/oauth2/code/accounts");
        }

        @Test
        void knowsTheAccountAfterTheCallback() throws Exception {
            MockHttpSession session = signIn("ana");

            mvc.perform(get("/api/me").session(session))
                    .andExpect(jsonPath("$.signedIn").value(true))
                    .andExpect(jsonPath("$.id").value("ana"))
                    .andExpect(jsonPath("$.email").value("ana@example.com"));
        }

        @Test
        void refusesATokenFromAnotherIssuer() throws Exception {
            ACCOUNTS.signTokensAs("http://elsewhere.example/realms/prep");
            try {
                MvcResult callback = finishSignIn(startSignIn(), "ana");

                assertThat(callback.getResponse().getRedirectedUrl()).isEqualTo(BASE + SecurityConfig.SIGN_IN_FAILED);
                mvc.perform(get("/api/me").session((MockHttpSession) callback.getRequest().getSession()))
                        .andExpect(jsonPath("$.signedIn").value(false));
            } finally {
                ACCOUNTS.signTokensAs(ACCOUNTS.issuer());
            }
        }

        @Test
        void signsOutOfAccountsToo() throws Exception {
            MockHttpSession session = signIn("ana");
            Cookie csrf = csrfCookie(session);

            String location = mvc.perform(post("/logout").session(session).cookie(csrf).param("_csrf", csrf.getValue()))
                    .andExpect(status().is3xxRedirection())
                    .andReturn().getResponse().getRedirectedUrl();

            assertThat(location).startsWith(ACCOUNTS.issuer() + "/protocol/openid-connect/logout?");
            assertThat(location).contains("id_token_hint=", "post_logout_redirect_uri=http://localhost/practice/");
        }
    }

    @Nested
    class Progress {
        @Test
        void isSavedForTheSignedInAccountOnly() throws Exception {
            MockHttpSession ana = signIn("ana");
            Cookie csrf = csrfCookie(ana);
            mvc.perform(put(PROGRESS).session(ana).cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue())
                            .contentType(MediaType.APPLICATION_JSON).content("{\"notes\":\"two pointers\"}"))
                    .andExpect(status().isOk());

            mvc.perform(get(PROGRESS).session(ana)).andExpect(jsonPath("$.notes").value("two pointers"));
            mvc.perform(get(PROGRESS).session(signIn("ben"))).andExpect(jsonPath("$.notes").doesNotExist());
            mvc.perform(get(PROGRESS)).andExpect(jsonPath("$.status").value("new"));
        }

        @Test
        void needsSignInToSave() throws Exception {
            Cookie csrf = mvc.perform(get("/api/me")).andExpect(jsonPath("$.signedIn").value(false))
                    .andReturn().getResponse().getCookie(SecurityConfig.CSRF_COOKIE);

            mvc.perform(put(PROGRESS).cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue())
                            .contentType(MediaType.APPLICATION_JSON).content("{\"notes\":\"x\"}"))
                    .andExpect(status().isUnauthorized());
        }

        @Test
        void sharesTheCsrfCookieWithHonePages() throws Exception {
            Cookie csrf = mvc.perform(get("/api/me")).andReturn().getResponse().getCookie(SecurityConfig.CSRF_COOKIE);

            assertThat(csrf.getPath()).isEqualTo("/");
        }

        @Test
        void needsTheCsrfToken() throws Exception {
            MockHttpSession ana = signIn("ana");

            mvc.perform(put(PROGRESS).session(ana).contentType(MediaType.APPLICATION_JSON).content("{\"notes\":\"x\"}"))
                    .andExpect(status().isForbidden());
        }
    }

    @Nested
    class Languages {
        @Test
        void keepsProgressSavedBeforeLanguagesAsJava() throws Exception {
            MockHttpSession carol = signIn("carol");

            mvc.perform(get(PROGRESS).session(carol))
                    .andExpect(jsonPath("$.language").value("java"))
                    .andExpect(jsonPath("$.status").value("attempted"))
                    .andExpect(jsonPath("$.notes").value(TestHome.OLDER_NOTES));
            mvc.perform(get("/api/problems/two-sum/attempts").session(carol))
                    .andExpect(jsonPath("$[0].language").value("java"))
                    .andExpect(jsonPath("$[0].status").value("wrong_answer"));
        }

        @Test
        void refusesALanguageTheProblemDoesNotOffer() throws Exception {
            mvc.perform(get(PROGRESS).param("language", "python"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("language_not_offered"))
                    .andExpect(jsonPath("$.message").value("This problem is not available in Python yet."));
        }

        @Test
        void refusesAnUnknownLanguage() throws Exception {
            mvc.perform(get("/api/roadmap").param("language", "cobol"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("bad_request"));
        }
    }

    @Nested
    class LostSession {
        private static final String SUBMIT = "/api/problems/two-sum/submit";
        private static final String CODE = "{\"code\":\"class Solution {}\"}";

        private Cookie visitorCsrf() throws Exception {
            return mvc.perform(get("/api/me")).andReturn().getResponse().getCookie(SecurityConfig.CSRF_COOKIE);
        }

        private MockHttpServletRequestBuilder write(MockHttpServletRequestBuilder request, Cookie csrf) {
            return request.cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue()).contentType(MediaType.APPLICATION_JSON);
        }

        @Test
        void refusesToSaveForAnAccountWhoseSessionEnded() throws Exception {
            Cookie csrf = visitorCsrf();

            mvc.perform(write(put(PROGRESS), csrf).header(SessionCheck.HEADER, "ana").content(CODE))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.error").value("session_ended"))
                    .andExpect(jsonPath("$.message").value("Your session ended. Sign in again to save this."));
        }

        @Test
        void refusesASubmitWhoseResultCouldNotBeSaved() throws Exception {
            Cookie csrf = visitorCsrf();

            mvc.perform(write(post(SUBMIT), csrf).header(SessionCheck.HEADER, "ana").content(CODE))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.error").value("session_ended"));
        }

        @Test
        void stillLetsSignedOutVisitorsSubmit() throws Exception {
            Cookie csrf = visitorCsrf();

            mvc.perform(write(post(SUBMIT), csrf).content(CODE))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.message").value("Problem two-sum is not available yet"));
        }

        @Test
        void savesForTheAccountThatIsSignedIn() throws Exception {
            MockHttpSession ana = signIn("ana");
            Cookie csrf = csrfCookie(ana);

            mvc.perform(write(put(PROGRESS), csrf).session(ana).header(SessionCheck.HEADER, "ana").content("{\"notes\":\"x\"}"))
                    .andExpect(status().isOk());
        }
    }
}
