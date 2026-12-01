package dev.trace.account;

import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.security.oauth2.core.oidc.IdTokenClaimNames;
import org.springframework.security.oauth2.core.oidc.OidcScopes;

@Configuration
public class AccountsClientConfig {
    public static final String REGISTRATION_ID = "accounts";

    @Bean
    public ClientRegistrationRepository clientRegistrationRepository(AccountProperties accounts) {
        return new InMemoryClientRegistrationRepository(registration(accounts));
    }

    private static ClientRegistration registration(AccountProperties accounts) {
        return ClientRegistration.withRegistrationId(REGISTRATION_ID)
                .clientName("Accounts")
                .clientId(accounts.clientId())
                .clientSecret(accounts.clientSecret())
                .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_BASIC)
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .clientSettings(ClientRegistration.ClientSettings.builder().requireProofKey(true).build())
                .redirectUri("{baseUrl}/login/oauth2/code/{registrationId}")
                .scope(OidcScopes.OPENID, OidcScopes.EMAIL)
                .authorizationUri(accounts.endpoint("auth"))
                .tokenUri(accounts.endpoint("token"))
                .jwkSetUri(accounts.endpoint("certs"))
                .issuerUri(accounts.issuer())
                .userNameAttributeName(IdTokenClaimNames.SUB)
                .providerConfigurationMetadata(Map.of("end_session_endpoint", accounts.endpoint("logout")))
                .build();
    }
}
