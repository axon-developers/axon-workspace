package com.axon.service;

import com.axon.model.CreditCard;
import com.axon.model.Task;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class NotificationService {

    private final StorageService storageService;
    private final List<Map<String, Object>> pendingNotifications = new CopyOnWriteArrayList<>();
    private final Set<String> dismissedIds = ConcurrentHashMap.newKeySet();

    public NotificationService(StorageService storageService) {
        this.storageService = storageService;
    }

    public List<Map<String, Object>> getPendingNotifications() {
        checkAllRules();
        return new ArrayList<>(pendingNotifications);
    }

    public void dismissNotification(String id) {
        if (id != null) {
            dismissedIds.add(id);
            pendingNotifications.removeIf(n -> id.equals(n.get("id")));
        }
    }

    public void clearAllNotifications() {
        for (Map<String, Object> n : pendingNotifications) {
            Object id = n.get("id");
            if (id != null) dismissedIds.add(id.toString());
        }
        pendingNotifications.clear();
    }

    @Scheduled(fixedRate = 300000) // check every 5 minutes
    public void checkAllRules() {
        pendingNotifications.clear();
        LocalDate today = LocalDate.now();
        String todayStr = today.toString();

        // 1. Check stock trade quotas (remaining <= 5)
        try {
            List<?> accounts = storageService.readList("stocks", "accounts.json", Object.class);
            List<?> trades = storageService.readList("stocks", "trades.json", Object.class);
            if (!accounts.isEmpty()) {
                int used = trades.size();
                int allowed = accounts.size() * 30;
                int remaining = Math.max(0, allowed - used);
                if (remaining <= 5) {
                    String id = "quota-warning";
                    if (!dismissedIds.contains(id)) {
                        Map<String, Object> notif = new HashMap<>();
                        notif.put("id", id);
                        notif.put("type", "stocks");
                        notif.put("title", "Stock Trade Quota Alert");
                        notif.put("message", "Only " + remaining + " trades left for this quarter!");
                        notif.put("severity", remaining == 0 ? "error" : "warning");
                        notif.put("targetTab", "stocks");
                        pendingNotifications.add(notif);
                    }
                }
            }
        } catch (Exception ignored) {}

        // 2. Check overdue tasks
        try {
            List<Task> tasks = storageService.readList("todo", "tasks.json", Task.class);
            long overdue = tasks.stream().filter(t -> !t.isCompleted() && t.getDueDate() != null && t.getDueDate().compareTo(todayStr) < 0).count();
            if (overdue > 0) {
                String id = "overdue-tasks";
                if (!dismissedIds.contains(id)) {
                    Map<String, Object> notif = new HashMap<>();
                    notif.put("id", id);
                    notif.put("type", "todo");
                    notif.put("title", "Overdue Tasks Alert");
                    notif.put("message", overdue + " tasks are past due date");
                    notif.put("severity", "warning");
                    notif.put("targetTab", "todo");
                    pendingNotifications.add(notif);
                }
            }
        } catch (Exception ignored) {}

        // 3. Check credit cards due soon
        try {
            List<CreditCard> cards = storageService.readList("cards", "cards.json", CreditCard.class);
            for (CreditCard card : cards) {
                if (card.getCurrentDue() > 0 && card.getDueDay() > 0) {
                    int dueDay = card.getDueDay();
                    int currentDay = today.getDayOfMonth();
                    int daysLeft = dueDay >= currentDay ? (dueDay - currentDay) : ((today.lengthOfMonth() - currentDay) + dueDay);
                    if (daysLeft <= 3) {
                        String id = "card-due-" + card.getId();
                        if (!dismissedIds.contains(id)) {
                            Map<String, Object> notif = new HashMap<>();
                            notif.put("id", id);
                            notif.put("type", "cards");
                            notif.put("title", "Credit Card Bill Due");
                            notif.put("message", card.getCardName() + " bill of $" + card.getCurrentDue() + " due in " + daysLeft + " days!");
                            notif.put("severity", "error");
                            notif.put("targetTab", "cards");
                            pendingNotifications.add(notif);
                        }
                    }
                }
            }
        } catch (Exception ignored) {}
    }
}
