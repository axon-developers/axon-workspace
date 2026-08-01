package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class ZoweUssFile {
    private String name;               // filename or dirname
    private String path;               // /u/user/file.txt
    private String type;               // "file" | "directory"
    private long size;
    private String permissions;        // rwxr-xr-x
    private String user;
    private String group;
    private String mtime;
    private String content;

    public ZoweUssFile() {}

    // --- Getters & Setters ---

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPath() { return path; }
    public void setPath(String path) { this.path = path; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public long getSize() { return size; }
    public void setSize(long size) { this.size = size; }

    public String getPermissions() { return permissions; }
    public void setPermissions(String permissions) { this.permissions = permissions; }

    public String getUser() { return user; }
    public void setUser(String user) { this.user = user; }

    public String getGroup() { return group; }
    public void setGroup(String group) { this.group = group; }

    public String getMtime() { return mtime; }
    public void setMtime(String mtime) { this.mtime = mtime; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
}
