package com.axon.controller;

import com.axon.service.NotificationService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "*")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping("/pending")
    public List<Map<String, Object>> getPending() {
        return notificationService.getPendingNotifications();
    }

    @DeleteMapping("/{id}")
    public void dismiss(@PathVariable String id) {
        notificationService.dismissNotification(id);
    }

    @DeleteMapping
    public void clearAll() {
        notificationService.clearAllNotifications();
    }
}
