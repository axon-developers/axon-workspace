package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class KubeProfile {

    private String id;
    private String alias;          // Friendly name e.g. "Prod US East"
    private String username;
    private String password;       // Stored server-side only, never sent to frontend
    private String role;           // IAM/LDAP role to assume
    private String region;         // AWS region, GCP region, Azure location
    private String namespace;      // Default namespace for this profile
    private String provider;       // "eks", "aks", "rancher", "generic"
    private String contextName;    // Generated kubeconfig context after login
    private String clusterName;    // Cluster display name from kconnect
    private String serverUrl;      // Kube API server URL (populated after connect)
    private String lastConnected;  // ISO timestamp
    private boolean isActive;      // Whether this is the active context
    private String loginStatus;    // "connected", "disconnected", "error"
    private String loginError;     // Last error message if any
    private String executionMode = "READ_ONLY"; // "READ_ONLY" (default) or "READ_WRITE_CONFIRMED"

    // Constructors
    public KubeProfile() {}

    // Getters and Setters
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

    public String getServerUrl() { return serverUrl; }
    public void setServerUrl(String serverUrl) { this.serverUrl = serverUrl; }

    public String getLastConnected() { return lastConnected; }
    public void setLastConnected(String lastConnected) { this.lastConnected = lastConnected; }

    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }

    public String getLoginStatus() { return loginStatus; }
    public void setLoginStatus(String loginStatus) { this.loginStatus = loginStatus; }

    public String getLoginError() { return loginError; }
    public void setLoginError(String loginError) { this.loginError = loginError; }

    public String getExecutionMode() { return executionMode != null ? executionMode : "READ_ONLY"; }
    public void setExecutionMode(String executionMode) { this.executionMode = executionMode; }
}
