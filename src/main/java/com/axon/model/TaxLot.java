package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class TaxLot {
    private String id;
    private String tradeId;
    private String accountId;
    private String symbol;
    private String purchaseDate; // yyyy-MM-dd
    private double quantity;
    private double costBasisPrice;
    private double totalCostBasis;
    private double remainingQuantity;

    public TaxLot() {}

    public TaxLot(String id, String tradeId, String accountId, String symbol, String purchaseDate, double quantity, double costBasisPrice) {
        this.id = id;
        this.tradeId = tradeId;
        this.accountId = accountId;
        this.symbol = symbol != null ? symbol.toUpperCase() : "";
        this.purchaseDate = purchaseDate;
        this.quantity = quantity;
        this.costBasisPrice = costBasisPrice;
        this.totalCostBasis = quantity * costBasisPrice;
        this.remainingQuantity = quantity;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTradeId() { return tradeId; }
    public void setTradeId(String tradeId) { this.tradeId = tradeId; }

    public String getAccountId() { return accountId; }
    public void setAccountId(String accountId) { this.accountId = accountId; }

    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) { this.symbol = symbol; }

    public String getPurchaseDate() { return purchaseDate; }
    public void setPurchaseDate(String purchaseDate) { this.purchaseDate = purchaseDate; }

    public double getQuantity() { return quantity; }
    public void setQuantity(double quantity) { this.quantity = quantity; }

    public double getCostBasisPrice() { return costBasisPrice; }
    public void setCostBasisPrice(double costBasisPrice) { this.costBasisPrice = costBasisPrice; }

    public double getTotalCostBasis() { return totalCostBasis; }
    public void setTotalCostBasis(double totalCostBasis) { this.totalCostBasis = totalCostBasis; }

    public double getRemainingQuantity() { return remainingQuantity; }
    public void setRemainingQuantity(double remainingQuantity) { this.remainingQuantity = remainingQuantity; }
}
