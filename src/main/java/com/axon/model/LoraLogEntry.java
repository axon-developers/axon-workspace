package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public class LoraLogEntry {
    private String id;
    private String timestamp;         // e.g. "2026-08-01T00:24:00.123Z"
    private String logLevel;          // "INFO", "WARN", "ERROR", "DEBUG", "FATAL"
    private String podName;           // e.g. "payment-api-7b89f8c6d-9x2kp"
    private String containerName;     // e.g. "app"
    private String namespace;         // e.g. "prod"
    private String region;            // "us-east-1" | "us-east-2"
    private String appName;           // e.g. "payment-service"
    private String traceId;           // dd.trace-id
    private String logTrackingId;     // ctx.LogTrackingId
    private String message;           // Log text message
    private String rawJson;           // Raw JSON line if structured
    private Map<String, Object> attributes; // Parsed JSON attributes/fields

    public LoraLogEntry() {}

    // --- Getters & Setters ---

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }

    public String getLogLevel() { return logLevel; }
    public void setLogLevel(String logLevel) { this.logLevel = logLevel; }

    public String getPodName() { return podName; }
    public void setPodName(String podName) { this.podName = podName; }

    public String getContainerName() { return containerName; }
    public void setContainerName(String containerName) { this.containerName = containerName; }

    public String getNamespace() { return namespace; }
    public void setNamespace(String namespace) { this.namespace = namespace; }

    public String getRegion() { return region; }
    public void setRegion(String region) { this.region = region; }

    public String getAppName() { return appName; }
    public void setAppName(String appName) { this.appName = appName; }

    public String getTraceId() { return traceId; }
    public void setTraceId(String traceId) { this.traceId = traceId; }

    public String getLogTrackingId() { return logTrackingId; }
    public void setLogTrackingId(String logTrackingId) { this.logTrackingId = logTrackingId; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getRawJson() { return rawJson; }
    public void setRawJson(String rawJson) { this.rawJson = rawJson; }

    public Map<String, Object> getAttributes() { return attributes; }
    public void setAttributes(Map<String, Object> attributes) { this.attributes = attributes; }
}
