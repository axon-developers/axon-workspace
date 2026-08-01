package com.axon.controller;

import com.axon.model.WorldClockSetting;
import com.axon.service.StorageService;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/clocks")
@CrossOrigin(origins = "*")
public class ClockController {

    private static final String MODULE_NAME = "clocks";
    private static final String FILE_NAME = "clocks.json";
    private final StorageService storageService;

    public ClockController(StorageService storageService) {
        this.storageService = storageService;
    }

    @GetMapping
    public List<WorldClockSetting> getClocks() {
        List<WorldClockSetting> clocks = storageService.readList(MODULE_NAME, FILE_NAME, WorldClockSetting.class);
        if (clocks.isEmpty()) {
            // Seed defaults
            clocks.add(new WorldClockSetting(UUID.randomUUID().toString(), "Asia/Kolkata", "IST (India)", 1));
            clocks.add(new WorldClockSetting(UUID.randomUUID().toString(), "America/New_York", "EST / EDT (New York)", 2));
            clocks.add(new WorldClockSetting(UUID.randomUUID().toString(), "Europe/London", "GMT / BST (London)", 3));
            clocks.add(new WorldClockSetting(UUID.randomUUID().toString(), "Asia/Singapore", "SGT (Singapore)", 4));
            storageService.writeList(MODULE_NAME, FILE_NAME, clocks);
        }
        return clocks;
    }

    @PostMapping
    public WorldClockSetting saveClock(@RequestBody WorldClockSetting clock) {
        List<WorldClockSetting> clocks = getClocks();
        if (clock.getId() == null || clock.getId().isEmpty()) {
            clock.setId(UUID.randomUUID().toString());
            clocks.add(clock);
        } else {
            clocks = clocks.stream()
                    .map(c -> c.getId().equals(clock.getId()) ? clock : c)
                    .collect(Collectors.toList());
        }
        storageService.writeList(MODULE_NAME, FILE_NAME, clocks);
        return clock;
    }

    @PutMapping("/bulk")
    public List<WorldClockSetting> saveClocksBulk(@RequestBody List<WorldClockSetting> clocks) {
        storageService.writeList(MODULE_NAME, FILE_NAME, clocks);
        return clocks;
    }

    @DeleteMapping("/{id}")
    public void deleteClock(@PathVariable String id) {
        List<WorldClockSetting> clocks = getClocks();
        clocks = clocks.stream()
                .filter(c -> !c.getId().equals(id))
                .collect(Collectors.toList());
        storageService.writeList(MODULE_NAME, FILE_NAME, clocks);
    }
}
