package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class AlertRule {
    private String id;
    private String name;
    private String pattern;   // regex pattern (e.g. "ERROR|Exception|OOMKilled")
    private String severity;  // "HIGH", "MEDIUM", "LOW"
    private boolean enabled;

    public AlertRule() {
        this.enabled = true;
    }

    public AlertRule(String id, String name, String pattern, String severity, boolean enabled) {
        this.id = id;
        this.name = name;
        this.pattern = pattern;
        this.severity = severity;
        this.enabled = enabled;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPattern() { return pattern; }
    public void setPattern(String pattern) { this.pattern = pattern; }

    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
}
