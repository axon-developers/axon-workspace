package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class LoraPodInfo {
    private String name;          // e.g. "payment-api-7b89f8c6d-9x2kp"
    private String appLabel;      // e.g. "payment-service"
    private String namespace;     // e.g. "prod"
    private String phase;         // "Running", "Pending", "CrashLoopBackOff", "Terminating"
    private int restartCount;     // container restart count
    private String node;          // nodeName
    private String startedAt;     // timestamp
    private String region;        // "us-east-1" | "us-east-2"

    public LoraPodInfo() {}

    public LoraPodInfo(String name, String appLabel, String namespace, String phase, int restartCount, String node, String startedAt, String region) {
        this.name = name;
        this.appLabel = appLabel;
        this.namespace = namespace;
        this.phase = phase;
        this.restartCount = restartCount;
        this.node = node;
        this.startedAt = startedAt;
        this.region = region;
    }

    // --- Getters & Setters ---

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAppLabel() { return appLabel; }
    public void setAppLabel(String appLabel) { this.appLabel = appLabel; }

    public String getNamespace() { return namespace; }
    public void setNamespace(String namespace) { this.namespace = namespace; }

    public String getPhase() { return phase; }
    public void setPhase(String phase) { this.phase = phase; }

    public int getRestartCount() { return restartCount; }
    public void setRestartCount(int restartCount) { this.restartCount = restartCount; }

    public String getNode() { return node; }
    public void setNode(String node) { this.node = node; }

    public String getStartedAt() { return startedAt; }
    public void setStartedAt(String startedAt) { this.startedAt = startedAt; }

    public String getRegion() { return region; }
    public void setRegion(String region) { this.region = region; }
}
