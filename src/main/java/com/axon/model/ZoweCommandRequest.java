package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class ZoweCommandRequest {
    private String commandType;        // "files" | "jobs" | "console" | "tso" | "raw"
    private String command;            // e.g. "D A,L" or raw command args
    private String profile;            // profile name override (optional)
    private String dsn;                // optional DSN parameter
    private String member;             // optional member parameter
    private String path;               // optional USS path parameter

    public ZoweCommandRequest() {}

    // --- Getters & Setters ---

    public String getCommandType() { return commandType; }
    public void setCommandType(String commandType) { this.commandType = commandType; }

    public String getCommand() { return command; }
    public void setCommand(String command) { this.command = command; }

    public String getProfile() { return profile; }
    public void setProfile(String profile) { this.profile = profile; }

    public String getDsn() { return dsn; }
    public void setDsn(String dsn) { this.dsn = dsn; }

    public String getMember() { return member; }
    public void setMember(String member) { this.member = member; }

    public String getPath() { return path; }
    public void setPath(String path) { this.path = path; }
}
