package com.axon.controller;

import com.axon.model.Settings;
import com.axon.service.StorageService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private final StorageService storageService;

    public SettingsController(StorageService storageService) {
        this.storageService = storageService;
    }

    @GetMapping
    public Settings getSettings() {
        Settings settings = storageService.readObject("settings", "settings.json", Settings.class, new Settings());
        if (settings.getUserName() == null || settings.getUserName().trim().isEmpty()) {
            settings.setUserName("Axon User");
        }
        return settings;
    }

    @PostMapping
    public Settings saveSettings(@RequestBody Settings settings) {
        if (settings.getTheme() == null) settings.setTheme("dark");
        if (settings.getAccentColor() == null) settings.setAccentColor("purple");
        if (settings.getFontSize() == null) settings.setFontSize("medium");
        if (settings.getUserName() == null || settings.getUserName().trim().isEmpty()) {
            settings.setUserName("Axon User");
        }
        if (settings.getServerPort() < 1024 || settings.getServerPort() > 65535) {
            settings.setServerPort(8080);
        }

        storageService.writeObject("settings", "settings.json", settings);
        return settings;
    }
}
