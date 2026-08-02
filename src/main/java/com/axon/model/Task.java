package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class Task {
    private String id;
    private String title;
    private String description;
    private String status; // "BACKLOG", "TODO", "IN_PROGRESS", "DONE"
    private String dueDate; // yyyy-MM-dd
    private String dueTime; // HH:mm
    private String priority; // "P1", "P2", "P3", "P4"
    private String projectId; // "inbox", "work", "personal", etc.
    private String sectionId;
    private String label;
    private boolean completed;
    private List<Object> subtasks; // Generic list to accommodate subtask objects

    // Reminder fields
    private Integer reminderMinutesBefore; // 0=at time, 5, 15, 30, 60
    private boolean reminderFired;
    private String reminderTime; // legacy / computed

    // Recurring task fields
    private String recurringType; // "none", "daily", "weekly", "monthly", "weekdays"
    private String recurringDay;  // "MON", "TUE" ... or day number "1"..."31"
    private String nextDueDate;

    // Meta & Analytics
    private String createdAt;
    private String updatedAt;
    private String completedAt;
    private Integer timeSpentMinutes;
    private String noteId;
    private String sectionName;
    private String tagColor;

    public Task() {}

    // --- Getters & Setters ---

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getDueDate() { return dueDate; }
    public void setDueDate(String dueDate) { this.dueDate = dueDate; }

    public String getDueTime() { return dueTime; }
    public void setDueTime(String dueTime) { this.dueTime = dueTime; }

    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }

    public String getProjectId() { return projectId; }
    public void setProjectId(String projectId) { this.projectId = projectId; }

    public String getSectionId() { return sectionId; }
    public void setSectionId(String sectionId) { this.sectionId = sectionId; }

    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }

    public boolean isCompleted() { return completed; }
    public void setCompleted(boolean completed) { this.completed = completed; }

    public List<Object> getSubtasks() { return subtasks; }
    public void setSubtasks(List<Object> subtasks) { this.subtasks = subtasks; }

    public Integer getReminderMinutesBefore() { return reminderMinutesBefore; }
    public void setReminderMinutesBefore(Integer reminderMinutesBefore) { this.reminderMinutesBefore = reminderMinutesBefore; }

    public boolean isReminderFired() { return reminderFired; }
    public void setReminderFired(boolean reminderFired) { this.reminderFired = reminderFired; }

    public String getReminderTime() { return reminderTime; }
    public void setReminderTime(String reminderTime) { this.reminderTime = reminderTime; }

    public String getRecurringType() { return recurringType; }
    public void setRecurringType(String recurringType) { this.recurringType = recurringType; }

    public String getRecurringDay() { return recurringDay; }
    public void setRecurringDay(String recurringDay) { this.recurringDay = recurringDay; }

    public String getNextDueDate() { return nextDueDate; }
    public void setNextDueDate(String nextDueDate) { this.nextDueDate = nextDueDate; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }

    public String getCompletedAt() { return completedAt; }
    public void setCompletedAt(String completedAt) { this.completedAt = completedAt; }

    public Integer getTimeSpentMinutes() { return timeSpentMinutes; }
    public void setTimeSpentMinutes(Integer timeSpentMinutes) { this.timeSpentMinutes = timeSpentMinutes; }

    public String getNoteId() { return noteId; }
    public void setNoteId(String noteId) { this.noteId = noteId; }

    public String getSectionName() { return sectionName; }
    public void setSectionName(String sectionName) { this.sectionName = sectionName; }

    public String getTagColor() { return tagColor; }
    public void setTagColor(String tagColor) { this.tagColor = tagColor; }
}
