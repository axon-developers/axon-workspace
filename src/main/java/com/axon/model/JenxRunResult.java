package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class JenxRunResult {
    private String sequenceRunId;   // UUID for this execution instance
    private String sequenceId;
    private String sequenceName;
    private List<JenxStepResult> stepResults;
    private String status;          // "running" | "success" | "failed" | "aborted" | "cancelled"
    private String startedAt;
    private String completedAt;
    private long totalDurationMs;
    private int totalSteps;
    private int completedSteps;
    private int failedSteps;

    public JenxRunResult() {}

    // --- Getters & Setters ---

    public String getSequenceRunId() { return sequenceRunId; }
    public void setSequenceRunId(String sequenceRunId) { this.sequenceRunId = sequenceRunId; }

    public String getSequenceId() { return sequenceId; }
    public void setSequenceId(String sequenceId) { this.sequenceId = sequenceId; }

    public String getSequenceName() { return sequenceName; }
    public void setSequenceName(String sequenceName) { this.sequenceName = sequenceName; }

    public List<JenxStepResult> getStepResults() { return stepResults; }
    public void setStepResults(List<JenxStepResult> stepResults) { this.stepResults = stepResults; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getStartedAt() { return startedAt; }
    public void setStartedAt(String startedAt) { this.startedAt = startedAt; }

    public String getCompletedAt() { return completedAt; }
    public void setCompletedAt(String completedAt) { this.completedAt = completedAt; }

    public long getTotalDurationMs() { return totalDurationMs; }
    public void setTotalDurationMs(long totalDurationMs) { this.totalDurationMs = totalDurationMs; }

    public int getTotalSteps() { return totalSteps; }
    public void setTotalSteps(int totalSteps) { this.totalSteps = totalSteps; }

    public int getCompletedSteps() { return completedSteps; }
    public void setCompletedSteps(int completedSteps) { this.completedSteps = completedSteps; }

    public int getFailedSteps() { return failedSteps; }
    public void setFailedSteps(int failedSteps) { this.failedSteps = failedSteps; }
}
