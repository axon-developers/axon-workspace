package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class JenxJob {
    private String id;
    private String name;           // "Build Frontend"
    private String type;           // "build" | "deploy" | "destroy"
    private String jobUrl;         // Full Jenkins job URL
    private String configId;       // Reference to JenxConfig
    private List<JenxParam> params;
    private String description;
    private String appId;          // Link to parent JenxApp (optional)
    private String createdAt;
    private String updatedAt;

    public JenxJob() {}

    // --- Getters & Setters ---

    public String getAppId() { return appId; }
    public void setAppId(String appId) { this.appId = appId; }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getJobUrl() { return jobUrl; }
    public void setJobUrl(String jobUrl) { this.jobUrl = jobUrl; }

    public String getConfigId() { return configId; }
    public void setConfigId(String configId) { this.configId = configId; }

    public List<JenxParam> getParams() { return params; }
    public void setParams(List<JenxParam> params) { this.params = params; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}
