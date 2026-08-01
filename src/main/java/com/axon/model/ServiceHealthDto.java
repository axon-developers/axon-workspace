package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class ServiceHealthDto {
    private String service; // "kubemate", "jenx", "zowe", "lora"
    private String status;  // "UP", "DOWN", "UNKNOWN"
    private long latencyMs;
    private String message;

    public ServiceHealthDto() {}

    public ServiceHealthDto(String service, String status, long latencyMs, String message) {
        this.service = service;
        this.status = status;
        this.latencyMs = latencyMs;
        this.message = message;
    }

    public String getService() { return service; }
    public void setService(String service) { this.service = service; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public long getLatencyMs() { return latencyMs; }
    public void setLatencyMs(long latencyMs) { this.latencyMs = latencyMs; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
