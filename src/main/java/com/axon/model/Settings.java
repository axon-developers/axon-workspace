package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class Settings {
    private String theme;       // "dark", "light", "system"
    private String accentColor; // "purple", "blue", "teal", "rose", "amber"
    private String fontSize;    // "small", "medium", "large"
    private String userName;    // User display name
    private String userTitle;   // User role or title (e.g. "Software Engineer")
    private String profilePic;  // Base64 image string or avatar URI
    private boolean disableSslVerification; // Postman/Insomnia-style SSL certificate verification bypass
    private int serverPort; // Configurable HTTP listening port (default 8080)

    public Settings() {
        this.theme = "dark";
        this.accentColor = "purple";
        this.fontSize = "medium";
        this.userName = "Axon User";
        this.userTitle = "Workspace Lead";
        this.profilePic = "";
        this.disableSslVerification = false;
        this.serverPort = 8080;
    }

    public Settings(String theme, String accentColor, String fontSize, String userName, String userTitle, String profilePic) {
        this.theme = theme;
        this.accentColor = accentColor;
        this.fontSize = fontSize;
        this.userName = userName;
        this.userTitle = userTitle;
        this.profilePic = profilePic;
        this.disableSslVerification = false;
        this.serverPort = 8080;
    }

    public String getTheme() { return theme; }
    public void setTheme(String theme) { this.theme = theme; }

    public String getAccentColor() { return accentColor; }
    public void setAccentColor(String accentColor) { this.accentColor = accentColor; }

    public String getFontSize() { return fontSize; }
    public void setFontSize(String fontSize) { this.fontSize = fontSize; }

    public String getUserName() { return userName; }
    public void setUserName(String userName) { this.userName = userName; }

    public String getUserTitle() { return userTitle; }
    public void setUserTitle(String userTitle) { this.userTitle = userTitle; }

    public String getProfilePic() { return profilePic; }
    public void setProfilePic(String profilePic) { this.profilePic = profilePic; }

    public boolean isDisableSslVerification() { return disableSslVerification; }
    public void setDisableSslVerification(boolean disableSslVerification) { this.disableSslVerification = disableSslVerification; }

    public int getServerPort() { return serverPort <= 0 ? 8080 : serverPort; }
    public void setServerPort(int serverPort) { this.serverPort = serverPort; }
}
