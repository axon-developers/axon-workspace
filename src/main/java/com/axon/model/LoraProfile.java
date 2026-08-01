package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class LoraProfile {

    private String id;
    private String alias;          // e.g. "Prod EKS US-East-1"
    private String username;
    private String password;       // Stored server-side only
    private String role;           // EKS_ROLE / IAM Role
    private String region;         // e.g. "us-east-1", "us-east-2"
    private String namespace;      // Default namespace
    private String provider = "eks"; // "eks", "aks", "gke", "generic"
    private String contextName;    // Generated kubectl context
    private String clusterName;    // Cluster display name
    private String lastConnected;  // ISO timestamp
    private boolean isActive;
    private String loginStatus = "disconnected"; // "connected", "disconnected", "error"
    private String loginError;

    public LoraProfile() {}

    // --- Getters & Setters ---

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getAlias() { return alias; }
    public void setAlias(String alias) { this.alias = alias; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getRegion() { return region; }
    public void setRegion(String region) { this.region = region; }

    public String getNamespace() { return namespace; }
    public void setNamespace(String namespace) { this.namespace = namespace; }

    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }

    public String getContextName() { return contextName; }
    public void setContextName(String contextName) { this.contextName = contextName; }

    public String getClusterName() { return clusterName; }
    public void setClusterName(String clusterName) { this.clusterName = clusterName; }

    public String getLastConnected() { return lastConnected; }
    public void setLastConnected(String lastConnected) { this.lastConnected = lastConnected; }

    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }

    public String getLoginStatus() { return loginStatus; }
    public void setLoginStatus(String loginStatus) { this.loginStatus = loginStatus; }

    public String getLoginError() { return loginError; }
    public void setLoginError(String loginError) { this.loginError = loginError; }
}
