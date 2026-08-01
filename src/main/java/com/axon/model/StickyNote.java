package com.axon.model;

public class StickyNote {
    private String id;
    private String content;
    private String color; // Tailwind color class e.g., "bg-yellow-200"
    private int x; // Drag coordinate X
    private int y; // Drag coordinate Y

    public StickyNote() {}

    public StickyNote(String id, String content, String color, int x, int y) {
        this.id = id;
        this.content = content;
        this.color = color;
        this.x = x;
        this.y = y;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }

    public int getX() { return x; }
    public void setX(int x) { this.x = x; }

    public int getY() { return y; }
    public void setY(int y) { this.y = y; }
}
