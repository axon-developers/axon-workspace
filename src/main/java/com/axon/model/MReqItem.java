package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.Map;
import java.util.HashMap;

@JsonIgnoreProperties(ignoreUnknown = true)
public class MReqItem {
    private String id;
    private String name;
    private String method; // "GET", "POST", "PUT", "DELETE", "PATCH"
    private String url;
    private Map<String, String> headers = new HashMap<>();
    private String body;
    private Integer expectedStatus = 200;
    private Long maxLatencyMs = 2000L;
    private String extractVarName;
    private String extractRegex;
    private String oauthProfileId;
    private Boolean ignoreSslErrors;

    public MReqItem() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }

    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }

    public Map<String, String> getHeaders() { return headers; }
    public void setHeaders(Map<String, String> headers) { this.headers = headers; }

    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }

    public Integer getExpectedStatus() { return expectedStatus; }
    public void setExpectedStatus(Integer expectedStatus) { this.expectedStatus = expectedStatus; }

    public Long getMaxLatencyMs() { return maxLatencyMs; }
    public void setMaxLatencyMs(Long maxLatencyMs) { this.maxLatencyMs = maxLatencyMs; }

    public String getExtractVarName() { return extractVarName; }
    public void setExtractVarName(String extractVarName) { this.extractVarName = extractVarName; }

    public String getExtractRegex() { return extractRegex; }
    public void setExtractRegex(String extractRegex) { this.extractRegex = extractRegex; }

    public String getOauthProfileId() { return oauthProfileId; }
    public void setOauthProfileId(String oauthProfileId) { this.oauthProfileId = oauthProfileId; }

    public Boolean getIgnoreSslErrors() { return ignoreSslErrors; }
    public void setIgnoreSslErrors(Boolean ignoreSslErrors) { this.ignoreSslErrors = ignoreSslErrors; }
}
