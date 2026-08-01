package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class JenxConfig {
    private String id;
    private String displayName;      // e.g. "Production Jenkins"
    private String jenkinsUrl;       // https://jenkins.example.com
    private String username;
    private String apiToken;         // Stored server-side only, never sent to browser
    private String createdAt;
    private String lastTestedAt;
    private String connectionStatus; // "ok" | "error" | "untested"
    private String connectionMessage;
    private String jenkinsVersion;   // Captured from test connection

    public JenxConfig() {}

    // --- Getters & Setters ---

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }

    public String getJenkinsUrl() { return jenkinsUrl; }
    public void setJenkinsUrl(String jenkinsUrl) { this.jenkinsUrl = jenkinsUrl; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getApiToken() { return apiToken; }
    public void setApiToken(String apiToken) { this.apiToken = apiToken; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getLastTestedAt() { return lastTestedAt; }
    public void setLastTestedAt(String lastTestedAt) { this.lastTestedAt = lastTestedAt; }

    public String getConnectionStatus() { return connectionStatus; }
    public void setConnectionStatus(String connectionStatus) { this.connectionStatus = connectionStatus; }

    public String getConnectionMessage() { return connectionMessage; }
    public void setConnectionMessage(String connectionMessage) { this.connectionMessage = connectionMessage; }

    public String getJenkinsVersion() { return jenkinsVersion; }
    public void setJenkinsVersion(String jenkinsVersion) { this.jenkinsVersion = jenkinsVersion; }
}
