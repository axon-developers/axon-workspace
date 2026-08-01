package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class LoraTraceView {
    private String traceId;
    private int totalSpans;
    private long totalDurationMs;
    private List<LoraTraceSpan> spans;
    private List<LoraLogEntry> logs;

    public LoraTraceView() {}

    public LoraTraceView(String traceId, int totalSpans, long totalDurationMs, List<LoraTraceSpan> spans, List<LoraLogEntry> logs) {
        this.traceId = traceId;
        this.totalSpans = totalSpans;
        this.totalDurationMs = totalDurationMs;
        this.spans = spans;
        this.logs = logs;
    }

    public String getTraceId() { return traceId; }
    public void setTraceId(String traceId) { this.traceId = traceId; }

    public int getTotalSpans() { return totalSpans; }
    public void setTotalSpans(int totalSpans) { this.totalSpans = totalSpans; }

    public long getTotalDurationMs() { return totalDurationMs; }
    public void setTotalDurationMs(long totalDurationMs) { this.totalDurationMs = totalDurationMs; }

    public List<LoraTraceSpan> getSpans() { return spans; }
    public void setSpans(List<LoraTraceSpan> spans) { this.spans = spans; }

    public List<LoraLogEntry> getLogs() { return logs; }
    public void setLogs(List<LoraLogEntry> logs) { this.logs = logs; }
}
