package dev.trace.config;

import java.io.IOException;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.resource.PathResourceResolver;

class SpaResourceResolver extends PathResourceResolver {

    @Override
    protected Resource getResource(String resourcePath, Resource location) throws IOException {
        Resource requested = location.createRelative(resourcePath);
        if (requested.exists() && requested.isReadable()) return requested;
        if (resourcePath.startsWith("api/") || resourcePath.contains(".")) return null;
        Resource index = location.createRelative("index.html");
        return index.exists() ? index : null;
    }
}
