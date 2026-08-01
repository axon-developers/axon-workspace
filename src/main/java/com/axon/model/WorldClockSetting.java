package com.axon.model;

public class WorldClockSetting {
    private String id;
    private String timezone; // ZoneId string, e.g., "America/New_York"
    private String label;    // Custom name, e.g., "EST - New York"
    private int displayOrder;

    public WorldClockSetting() {}

    public WorldClockSetting(String id, String timezone, String label, int displayOrder) {
        this.id = id;
        this.timezone = timezone;
        this.label = label;
        this.displayOrder = displayOrder;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }

    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }

    public int getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(int displayOrder) { this.displayOrder = displayOrder; }
}
