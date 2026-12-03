package dev.trace.config;

import dev.trace.account.SessionCheckInterceptor;
import dev.trace.judge.RunLimitInterceptor;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {
    private static final Duration HASHED_ASSET_LIFETIME = Duration.ofDays(365);

    private final TraceProperties properties;
    private final SessionCheckInterceptor sessionCheck;
    private final RunLimitInterceptor runLimit;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(sessionCheck).addPathPatterns(SessionCheckInterceptor.PATHS);
        registry.addInterceptor(runLimit).addPathPatterns(RunLimitInterceptor.PATHS);
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        registry.addViewController("/").setViewName("forward:/index.html");
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String frontend = properties.frontendDir() + "/";
        registry.addResourceHandler("/assets/**")
                .addResourceLocations(new FileSystemResource(frontend + "assets/"))
                .setCacheControl(CacheControl.maxAge(HASHED_ASSET_LIFETIME).cachePublic().immutable());
        registry.addResourceHandler("/**")
                .addResourceLocations(new FileSystemResource(frontend))
                .setCacheControl(CacheControl.noCache())
                .resourceChain(true)
                .addResolver(new SpaResourceResolver());
    }
}
