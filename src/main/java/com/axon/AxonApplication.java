package com.axon;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;

import java.awt.Desktop;
import java.net.URI;

@SpringBootApplication
public class AxonApplication {

    public static void main(String[] args) {
        // Disable headless mode if possible to allow Desktop browsing on Windows
        System.setProperty("java.awt.headless", "false");
        SpringApplication.run(AxonApplication.class, args);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void launchBrowserOnStartup() {
        String url = "http://localhost:8080";
        try {
            if (Desktop.isDesktopSupported() && Desktop.getDesktop().isSupported(Desktop.Action.BROWSE)) {
                Desktop.getDesktop().browse(new URI(url));
            } else {
                // Windows fallback CLI browser launch command
                Runtime.getRuntime().exec("cmd /c start " + url);
            }
        } catch (Exception e) {
            System.out.println("Axon running locally at: " + url + " (Auto-open browser notice: " + e.getMessage() + ")");
        }
    }
}
