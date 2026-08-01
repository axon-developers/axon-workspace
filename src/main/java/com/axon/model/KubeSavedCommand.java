package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class KubeSavedCommand {

    private String id;
    private String name;           // e.g. "Restart API Gateway"
    private String command;        // Full kubectl command string
    private String category;       // "inspect", "ops", "debug", "scale", "rbac", "network", "custom"
    private String description;    // Optional human description
    private String namespace;      // Suggested namespace context
    private String lastRun;        // ISO timestamp of last execution
    private String lastOutput;     // Truncated last stdout (max 500 chars)
    private int lastExitCode;      // Exit code of last run
    private boolean isFavorite;    // Pinned to top of runbook

    // Constructors
    public KubeSavedCommand() {}

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCommand() { return command; }
    public void setCommand(String command) { this.command = command; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getNamespace() { return namespace; }
    public void setNamespace(String namespace) { this.namespace = namespace; }

    public String getLastRun() { return lastRun; }
    public void setLastRun(String lastRun) { this.lastRun = lastRun; }

    public String getLastOutput() { return lastOutput; }
    public void setLastOutput(String lastOutput) { this.lastOutput = lastOutput; }

    public int getLastExitCode() { return lastExitCode; }
    public void setLastExitCode(int lastExitCode) { this.lastExitCode = lastExitCode; }

    public boolean isFavorite() { return isFavorite; }
    public void setFavorite(boolean favorite) { isFavorite = favorite; }
}
