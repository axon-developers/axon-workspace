package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class LoraSavedQuery {
    private String id;
    private String name;              // e.g. "Payment Gateway Exceptions"
    private String searchQuery;       // e.g. "Exception OR Error"
    private String levelFilter;       // "ERROR", "WARN", "ALL"
    private String profileId;         // e.g. "profile-123"
    private String regionFilter;      // "us-east-1", "us-east-2", "all"
    private String namespaceFilter;   // "prod", "staging", etc.
    private String podFilter;         // pod search pattern
    private String traceIdFilter;     // dd.trace-id filter
    private String trackingIdFilter;  // ctx.LogTrackingId filter
    private String selectedPods;      // comma-separated pod names
    private String timeRange;         // "5m", "15m", "1h", "live"
    private boolean pinned;
    private String createdAt;

    public LoraSavedQuery() {}

    // --- Getters & Setters ---

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getProfileId() { return profileId; }
    public void setProfileId(String profileId) { this.profileId = profileId; }

    public String getSearchQuery() { return searchQuery; }
    public void setSearchQuery(String searchQuery) { this.searchQuery = searchQuery; }

    public String getTraceIdFilter() { return traceIdFilter; }
    public void setTraceIdFilter(String traceIdFilter) { this.traceIdFilter = traceIdFilter; }

    public String getTrackingIdFilter() { return trackingIdFilter; }
    public void setTrackingIdFilter(String trackingIdFilter) { this.trackingIdFilter = trackingIdFilter; }

    public String getLevelFilter() { return levelFilter; }
    public void setLevelFilter(String levelFilter) { this.levelFilter = levelFilter; }

    public String getRegionFilter() { return regionFilter; }
    public void setRegionFilter(String regionFilter) { this.regionFilter = regionFilter; }

    public String getPodFilter() { return podFilter; }
    public void setPodFilter(String podFilter) { this.podFilter = podFilter; }

    public String getSelectedPods() { return selectedPods; }
    public void setSelectedPods(String selectedPods) { this.selectedPods = selectedPods; }

    public String getNamespaceFilter() { return namespaceFilter; }
    public void setNamespaceFilter(String namespaceFilter) { this.namespaceFilter = namespaceFilter; }

    public String getTimeRange() { return timeRange; }
    public void setTimeRange(String timeRange) { this.timeRange = timeRange; }

    public boolean isPinned() { return pinned; }
    public void setPinned(boolean pinned) { this.pinned = pinned; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
