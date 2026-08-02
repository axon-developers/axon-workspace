package com.axon.controller;

import com.axon.model.Task;
import com.axon.service.StorageService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/todo")
@CrossOrigin(origins = "*")
public class TodoController {

    private static final String MODULE_NAME = "todo";
    private static final String FILE_NAME = "tasks.json";
    private final StorageService storageService;

    public TodoController(StorageService storageService) {
        this.storageService = storageService;
    }

    @GetMapping("/tasks")
    public List<Task> getTasks() {
        return storageService.readList(MODULE_NAME, FILE_NAME, Task.class);
    }

    @PostMapping("/tasks")
    public Task saveTask(@RequestBody Task task) {
        List<Task> tasks = getTasks();
        if (task.getId() == null || task.getId().isEmpty()) {
            task.setId(UUID.randomUUID().toString());
            tasks.add(task);
        } else {
            tasks = tasks.stream()
                    .map(t -> t.getId().equals(task.getId()) ? task : t)
                    .collect(Collectors.toList());
        }
        storageService.writeList(MODULE_NAME, FILE_NAME, tasks);
        return task;
    }

    @PutMapping("/tasks/bulk")
    public List<Task> saveTasksBulk(@RequestBody List<Task> tasks) {
        storageService.writeList(MODULE_NAME, FILE_NAME, tasks);
        return tasks;
    }

    @DeleteMapping("/tasks/{id}")
    public void deleteTask(@PathVariable String id) {
        List<Task> tasks = getTasks();
        tasks = tasks.stream()
                .filter(t -> !t.getId().equals(id))
                .collect(Collectors.toList());
        storageService.writeList(MODULE_NAME, FILE_NAME, tasks);
    }

    @GetMapping("/stats")
    public java.util.Map<String, Object> getTaskStats() {
        List<Task> tasks = getTasks();
        String today = java.time.LocalDate.now().toString();

        long totalOpen = tasks.stream().filter(t -> !t.isCompleted()).count();
        long overdue = tasks.stream().filter(t -> !t.isCompleted() && t.getDueDate() != null && t.getDueDate().compareTo(today) < 0).count();
        long dueToday = tasks.stream().filter(t -> !t.isCompleted() && today.equals(t.getDueDate())).count();
        long highPriority = tasks.stream().filter(t -> !t.isCompleted() && "P1".equalsIgnoreCase(t.getPriority())).count();

        long completedToday = tasks.stream().filter(t -> t.isCompleted() && ((t.getCompletedAt() != null && t.getCompletedAt().startsWith(today)) || today.equals(t.getDueDate()))).count();
        int totalTimeSpent = tasks.stream().filter(t -> t.getTimeSpentMinutes() != null).mapToInt(Task::getTimeSpentMinutes).sum();

        // Calculate 7-day completion count history
        java.util.Map<String, Integer> last7DaysCompleted = new java.util.LinkedHashMap<>();
        java.time.LocalDate now = java.time.LocalDate.now();
        for (int i = 6; i >= 0; i--) {
            String dateStr = now.minusDays(i).toString();
            long count = tasks.stream()
                    .filter(t -> t.isCompleted() && ((t.getCompletedAt() != null && t.getCompletedAt().startsWith(dateStr)) || dateStr.equals(t.getDueDate())))
                    .count();
            last7DaysCompleted.put(dateStr, (int) count);
        }

        // Streak calculation
        int streak = 0;
        java.time.LocalDate checkDate = now;
        while (true) {
            String dStr = checkDate.toString();
            long count = tasks.stream()
                    .filter(t -> t.isCompleted() && ((t.getCompletedAt() != null && t.getCompletedAt().startsWith(dStr)) || dStr.equals(t.getDueDate())))
                    .count();
            if (count > 0) {
                streak++;
                checkDate = checkDate.minusDays(1);
            } else if (checkDate.equals(now)) {
                // If nothing completed today yet, check yesterday to keep streak active
                checkDate = checkDate.minusDays(1);
            } else {
                break;
            }
        }

        java.util.Map<String, Object> stats = new java.util.HashMap<>();
        stats.put("totalOpen", totalOpen);
        stats.put("overdueCount", overdue);
        stats.put("dueTodayCount", dueToday);
        stats.put("highPriorityCount", highPriority);
        stats.put("completedToday", completedToday);
        stats.put("totalTimeSpentMinutes", totalTimeSpent);
        stats.put("streakDays", streak);
        stats.put("last7DaysCompleted", last7DaysCompleted);
        return stats;
    }
}
