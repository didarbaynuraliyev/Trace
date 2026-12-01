package dev.trace.account;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "trace.accounts")
public record AccountProperties(
        @DefaultValue("http://localhost:8180/realms/prep") String issuer,
        @DefaultValue("trace") String clientId,
        @DefaultValue("") String clientSecret) {

    public String endpoint(String name) {
        return issuer + "/protocol/openid-connect/" + name;
    }
}
