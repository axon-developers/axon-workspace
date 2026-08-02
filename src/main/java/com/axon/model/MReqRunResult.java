package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;
import java.util.ArrayList;

@JsonIgnoreProperties(ignoreUnknown = true)
public class MReqRunResult {
    private String runId;
    private String setId;
    private String setName;
    private String timestamp;
    private long durationMs;
    private int totalRequests;
    private int passedCount;
    private int failedCount;
    private double avgLatencyMs;
    private List<IterationLog> logs = new ArrayList<>();

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class IterationLog {
        public int iterationIndex;
        public String requestId;
        public String requestName;
        public String method;
        public String url;
        public int statusCode;
        public long latencyMs;
        public boolean passed;
        public String failureReason;
        public String responseBody;
        public boolean isSslError;
        public String sslFailureDetails;
    }

    public MReqRunResult() {}

    public String getRunId() { return runId; }
    public void setRunId(String runId) { this.runId = runId; }

    public String getSetId() { return setId; }
    public void setSetId(String setId) { this.setId = setId; }

    public String getSetName() { return setName; }
    public void setSetName(String setName) { this.setName = setName; }

    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }

    public long getDurationMs() { return durationMs; }
    public void setDurationMs(long durationMs) { this.durationMs = durationMs; }

    public int getTotalRequests() { return totalRequests; }
    public void setTotalRequests(int totalRequests) { this.totalRequests = totalRequests; }

    public int getPassedCount() { return passedCount; }
    public void setPassedCount(int passedCount) { this.passedCount = passedCount; }

    public int getFailedCount() { return failedCount; }
    public void setFailedCount(int failedCount) { this.failedCount = failedCount; }

    public double getAvgLatencyMs() { return avgLatencyMs; }
    public void setAvgLatencyMs(double avgLatencyMs) { this.avgLatencyMs = avgLatencyMs; }

    public List<IterationLog> getLogs() { return logs; }
    public void setLogs(List<IterationLog> logs) { this.logs = logs; }
}
