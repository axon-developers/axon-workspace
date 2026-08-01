package com.axon.model;

public class Note {
    private String id;
    private String title;
    private String content; // Markdown content
    private String notebook; // Notebook category
    private String createdAt;
    private String updatedAt;

    public Note() {}

    public Note(String id, String title, String content, String notebook, String createdAt, String updatedAt) {
        this.id = id;
        this.title = title;
        this.content = content;
        this.notebook = notebook;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getNotebook() { return notebook; }
    public void setNotebook(String notebook) { this.notebook = notebook; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}
