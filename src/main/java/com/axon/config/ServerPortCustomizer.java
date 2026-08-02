package com.axon.config;

import com.axon.model.Settings;
import com.axon.service.StorageService;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.boot.web.servlet.server.ConfigurableServletWebServerFactory;
import org.springframework.stereotype.Component;

@Component
public class ServerPortCustomizer implements WebServerFactoryCustomizer<ConfigurableServletWebServerFactory> {

    private final StorageService storageService;

    public ServerPortCustomizer(StorageService storageService) {
        this.storageService = storageService;
    }

    @Override
    public void customize(ConfigurableServletWebServerFactory factory) {
        // 1. Check if PORT or SERVER_PORT environment variable is explicitly set
        String envPort = System.getenv("PORT");
        if (envPort == null || envPort.isBlank()) {
            envPort = System.getenv("SERVER_PORT");
        }

        if (envPort != null && !envPort.isBlank()) {
            try {
                int port = Integer.parseInt(envPort.trim());
                if (port >= 1024 && port <= 65535) {
                    factory.setPort(port);
                    return;
                }
            } catch (NumberFormatException ignored) {}
        }

        // 2. Check system property (e.g. -Dserver.port=9090)
        String sysPort = System.getProperty("server.port");
        if (sysPort != null && !sysPort.isBlank()) {
            try {
                int port = Integer.parseInt(sysPort.trim());
                if (port >= 1024 && port <= 65535) {
                    factory.setPort(port);
                    return;
                }
            } catch (NumberFormatException ignored) {}
        }

        // 3. Fallback to saved user setting in ~/.axon/settings/settings.json
        try {
            Settings settings = storageService.readObject("settings", "settings.json", Settings.class, new Settings());
            if (settings != null && settings.getServerPort() >= 1024 && settings.getServerPort() <= 65535) {
                factory.setPort(settings.getServerPort());
            }
        } catch (Exception ignored) {}
    }
}
