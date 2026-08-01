package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class JenxParam {
    private String key;
    private String defaultValue;
    private String description;
    private boolean required;
    private String type;           // "string" | "number" | "boolean" | "choice"
    private List<String> choices;  // Only for type="choice"

    public JenxParam() {}

    public JenxParam(String key, String defaultValue, String type) {
        this.key = key;
        this.defaultValue = defaultValue;
        this.type = type;
        this.required = false;
    }

    // --- Getters & Setters ---

    public String getKey() { return key; }
    public void setKey(String key) { this.key = key; }

    public String getDefaultValue() { return defaultValue; }
    public void setDefaultValue(String defaultValue) { this.defaultValue = defaultValue; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public boolean isRequired() { return required; }
    public void setRequired(boolean required) { this.required = required; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public List<String> getChoices() { return choices; }
    public void setChoices(List<String> choices) { this.choices = choices; }
}
