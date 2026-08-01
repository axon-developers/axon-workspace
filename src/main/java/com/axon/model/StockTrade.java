package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class StockTrade {
    private String id;
    private String accountId;
    private String accountName;
    private String symbol;
    private String stockName;
    private String type; // "BUY" or "SELL"
    private double quantity;
    private double price;
    private double totalAmount;
    private String tradeDate; // ISO-8601 string: yyyy-MM-dd
    private String quarter;   // Format: "YYYY-Q1", "YYYY-Q2", etc.
    private String notes;

    public StockTrade() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getAccountId() { return accountId; }
    public void setAccountId(String accountId) { this.accountId = accountId; }

    public String getAccountName() { return accountName; }
    public void setAccountName(String accountName) { this.accountName = accountName; }

    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) {
        this.symbol = symbol != null ? symbol.toUpperCase() : null;
    }

    public String getStockName() { return stockName; }
    public void setStockName(String stockName) { this.stockName = stockName; }

    public String getType() { return type; }
    public void setType(String type) {
        this.type = type != null ? type.toUpperCase() : "BUY";
    }

    public double getQuantity() { return quantity; }
    public void setQuantity(double quantity) {
        this.quantity = quantity;
        recalculateTotal();
    }

    public double getPrice() { return price; }
    public void setPrice(double price) {
        this.price = price;
        recalculateTotal();
    }

    public double getTotalAmount() { return totalAmount; }
    public void setTotalAmount(double totalAmount) { this.totalAmount = totalAmount; }

    public String getTradeDate() { return tradeDate; }
    public void setTradeDate(String tradeDate) {
        this.tradeDate = tradeDate;
        this.quarter = computeQuarterFromDate(tradeDate);
    }

    public String getQuarter() { return quarter; }
    public void setQuarter(String quarter) { this.quarter = quarter; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    private void recalculateTotal() {
        this.totalAmount = this.quantity * this.price;
    }

    public static String computeQuarterFromDate(String dateStr) {
        if (dateStr == null || dateStr.length() < 7) {
            return "";
        }
        try {
            int year = Integer.parseInt(dateStr.substring(0, 4));
            int month = Integer.parseInt(dateStr.substring(5, 7));
            int q = (month - 1) / 3 + 1;
            return year + "-Q" + q;
        } catch (Exception e) {
            return "";
        }
    }
}
