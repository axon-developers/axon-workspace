package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public class JenxSequenceStep {
    private String id;
    private String jobId;                         // Reference to JenxJob
    private int order;                            // Execution order (0-based)
    private String alias;                         // Short name used in {{alias.varName}} templates
    private Map<String, String> paramOverrides;   // e.g. { "VERSION": "{{build.buildNumber}}" }
    private String outputCaptureVar;              // Name to store captured value as (e.g. "buildNumber")
    private String outputCaptureRegex;            // Regex with group 1 = the value to capture
    private String outputPrefixTemplate;          // e.g. "1.0.0.{{value}}" applied to captured value

    public JenxSequenceStep() {}

    // --- Getters & Setters ---

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getJobId() { return jobId; }
    public void setJobId(String jobId) { this.jobId = jobId; }

    public int getOrder() { return order; }
    public void setOrder(int order) { this.order = order; }

    public String getAlias() { return alias; }
    public void setAlias(String alias) { this.alias = alias; }

    public Map<String, String> getParamOverrides() { return paramOverrides; }
    public void setParamOverrides(Map<String, String> paramOverrides) { this.paramOverrides = paramOverrides; }

    public String getOutputCaptureVar() { return outputCaptureVar; }
    public void setOutputCaptureVar(String outputCaptureVar) { this.outputCaptureVar = outputCaptureVar; }

    public String getOutputCaptureRegex() { return outputCaptureRegex; }
    public void setOutputCaptureRegex(String outputCaptureRegex) { this.outputCaptureRegex = outputCaptureRegex; }

    public String getOutputPrefixTemplate() { return outputPrefixTemplate; }
    public void setOutputPrefixTemplate(String outputPrefixTemplate) { this.outputPrefixTemplate = outputPrefixTemplate; }
}
