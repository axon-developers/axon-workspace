package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class LoraTraceSpan {
    private String service;      // appName or podName prefix
    private String podName;
    private String region;
    private String logLevel;     // highest log level in span
    private String message;      // primary message summary
    private String timestamp;
    private long offsetMs;       // ms offset from trace start
    private List<LoraLogEntry> logs;

    public LoraTraceSpan() {}

    public LoraTraceSpan(String service, String podName, String region, String logLevel, String message, String timestamp, long offsetMs, List<LoraLogEntry> logs) {
        this.service = service;
        this.podName = podName;
        this.region = region;
        this.logLevel = logLevel;
        this.message = message;
        this.timestamp = timestamp;
        this.offsetMs = offsetMs;
        this.logs = logs;
    }

    public String getService() { return service; }
    public void setService(String service) { this.service = service; }

    public String getPodName() { return podName; }
    public void setPodName(String podName) { this.podName = podName; }

    public String getRegion() { return region; }
    public void setRegion(String region) { this.region = region; }

    public String getLogLevel() { return logLevel; }
    public void setLogLevel(String logLevel) { this.logLevel = logLevel; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }

    public long getOffsetMs() { return offsetMs; }
    public void setOffsetMs(long offsetMs) { this.offsetMs = offsetMs; }

    public List<LoraLogEntry> getLogs() { return logs; }
    public void setLogs(List<LoraLogEntry> logs) { this.logs = logs; }
}
