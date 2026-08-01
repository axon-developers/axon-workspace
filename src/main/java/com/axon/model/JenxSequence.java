package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class JenxSequence {
    private String id;
    private String name;                        // "Full Deploy Pipeline"
    private String description;
    private List<JenxSequenceStep> steps;
    private boolean abortOnFailure;             // Abort remaining steps if one fails
    private String appId;                       // Parent application ID (optional)
    private String createdAt;
    private String updatedAt;
    private String lastRunAt;
    private String lastRunStatus;               // "success" | "failed" | "running" | "idle"
    private String lastRunId;

    public JenxSequence() {}

    // --- Getters & Setters ---

    public String getAppId() { return appId; }
    public void setAppId(String appId) { this.appId = appId; }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public List<JenxSequenceStep> getSteps() { return steps; }
    public void setSteps(List<JenxSequenceStep> steps) { this.steps = steps; }

    public boolean isAbortOnFailure() { return abortOnFailure; }
    public void setAbortOnFailure(boolean abortOnFailure) { this.abortOnFailure = abortOnFailure; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }

    public String getLastRunAt() { return lastRunAt; }
    public void setLastRunAt(String lastRunAt) { this.lastRunAt = lastRunAt; }

    public String getLastRunStatus() { return lastRunStatus; }
    public void setLastRunStatus(String lastRunStatus) { this.lastRunStatus = lastRunStatus; }

    public String getLastRunId() { return lastRunId; }
    public void setLastRunId(String lastRunId) { this.lastRunId = lastRunId; }
}
