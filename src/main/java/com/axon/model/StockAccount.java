package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class StockAccount {
    private String id;
    private String name;
    private String broker;
    private String accountNumber;
    private int quarterlyQuota = 30;
    private String color;

    public StockAccount() {}

    public StockAccount(String id, String name, String broker, String accountNumber, int quarterlyQuota, String color) {
        this.id = id;
        this.name = name;
        this.broker = broker;
        this.accountNumber = accountNumber;
        this.quarterlyQuota = quarterlyQuota;
        this.color = color;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getBroker() { return broker; }
    public void setBroker(String broker) { this.broker = broker; }

    public String getAccountNumber() { return accountNumber; }
    public void setAccountNumber(String accountNumber) { this.accountNumber = accountNumber; }

    public int getQuarterlyQuota() { return quarterlyQuota; }
    public void setQuarterlyQuota(int quarterlyQuota) { this.quarterlyQuota = quarterlyQuota; }

    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
}
