package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;
import java.util.ArrayList;
import java.util.Map;
import java.util.HashMap;

@JsonIgnoreProperties(ignoreUnknown = true)
public class MReqSet {
    private String id;
    private String name;
    private String description;
    private Integer intervalSeconds = 0; // 0 = one-shot
    private Integer concurrency = 5;
    private boolean parallel = true;
    private String csvText;
    private List<String> csvHeaders = new ArrayList<>();
    private List<MReqItem> requests = new ArrayList<>();
    private Map<String, String> environmentVars = new HashMap<>();
    private boolean enabled = true;
    private String oauthProfileId;
    private String createdAt;
    private String updatedAt;

    public MReqSet() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Integer getIntervalSeconds() { return intervalSeconds; }
    public void setIntervalSeconds(Integer intervalSeconds) { this.intervalSeconds = intervalSeconds; }

    public Integer getConcurrency() { return concurrency; }
    public void setConcurrency(Integer concurrency) { this.concurrency = concurrency; }

    public boolean isParallel() { return parallel; }
    public void setParallel(boolean parallel) { this.parallel = parallel; }

    public String getCsvText() { return csvText; }
    public void setCsvText(String csvText) { this.csvText = csvText; }

    public List<String> getCsvHeaders() { return csvHeaders; }
    public void setCsvHeaders(List<String> csvHeaders) { this.csvHeaders = csvHeaders; }

    public List<MReqItem> getRequests() { return requests; }
    public void setRequests(List<MReqItem> requests) { this.requests = requests; }

    public Map<String, String> getEnvironmentVars() { return environmentVars; }
    public void setEnvironmentVars(Map<String, String> environmentVars) { this.environmentVars = environmentVars; }

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }

    public String getOauthProfileId() { return oauthProfileId; }
    public void setOauthProfileId(String oauthProfileId) { this.oauthProfileId = oauthProfileId; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}
