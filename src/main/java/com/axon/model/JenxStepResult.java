package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public class JenxStepResult {
    private String stepId;
    private String jobId;
    private String jobName;
    private String jobType;
    private int jenkinsBuildNumber;           // Actual Jenkins build # returned after trigger
    private String status;                    // "pending" | "running" | "success" | "failed" | "aborted"
    private String consoleOutput;             // Last ~300 lines of console text
    private Map<String, String> capturedVars; // Output variables extracted from console
    private String resolvedParams;            // JSON snapshot of final params used
    private String startedAt;
    private String completedAt;
    private long durationMs;
    private String errorMessage;             // Human-readable error if failed

    public JenxStepResult() {}

    // --- Getters & Setters ---

    public String getStepId() { return stepId; }
    public void setStepId(String stepId) { this.stepId = stepId; }

    public String getJobId() { return jobId; }
    public void setJobId(String jobId) { this.jobId = jobId; }

    public String getJobName() { return jobName; }
    public void setJobName(String jobName) { this.jobName = jobName; }

    public String getJobType() { return jobType; }
    public void setJobType(String jobType) { this.jobType = jobType; }

    public int getJenkinsBuildNumber() { return jenkinsBuildNumber; }
    public void setJenkinsBuildNumber(int jenkinsBuildNumber) { this.jenkinsBuildNumber = jenkinsBuildNumber; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getConsoleOutput() { return consoleOutput; }
    public void setConsoleOutput(String consoleOutput) { this.consoleOutput = consoleOutput; }

    public Map<String, String> getCapturedVars() { return capturedVars; }
    public void setCapturedVars(Map<String, String> capturedVars) { this.capturedVars = capturedVars; }

    public String getResolvedParams() { return resolvedParams; }
    public void setResolvedParams(String resolvedParams) { this.resolvedParams = resolvedParams; }

    public String getStartedAt() { return startedAt; }
    public void setStartedAt(String startedAt) { this.startedAt = startedAt; }

    public String getCompletedAt() { return completedAt; }
    public void setCompletedAt(String completedAt) { this.completedAt = completedAt; }

    public long getDurationMs() { return durationMs; }
    public void setDurationMs(long durationMs) { this.durationMs = durationMs; }

    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
}
