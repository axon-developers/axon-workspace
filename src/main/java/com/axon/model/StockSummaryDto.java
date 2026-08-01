package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.ArrayList;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class StockSummaryDto {
    private String selectedQuarter;
    private int totalTradesAllowed;
    private int totalTradesUsed;
    private int totalTradesRemaining;
    private List<AccountQuotaDto> accountQuotas = new ArrayList<>();
    private List<HoldingDto> holdings = new ArrayList<>();

    public StockSummaryDto() {}

    public String getSelectedQuarter() { return selectedQuarter; }
    public void setSelectedQuarter(String selectedQuarter) { this.selectedQuarter = selectedQuarter; }

    public int getTotalTradesAllowed() { return totalTradesAllowed; }
    public void setTotalTradesAllowed(int totalTradesAllowed) { this.totalTradesAllowed = totalTradesAllowed; }

    public int getTotalTradesUsed() { return totalTradesUsed; }
    public void setTotalTradesUsed(int totalTradesUsed) { this.totalTradesUsed = totalTradesUsed; }

    public int getTotalTradesRemaining() { return totalTradesRemaining; }
    public void setTotalTradesRemaining(int totalTradesRemaining) { this.totalTradesRemaining = totalTradesRemaining; }

    public List<AccountQuotaDto> getAccountQuotas() { return accountQuotas; }
    public void setAccountQuotas(List<AccountQuotaDto> accountQuotas) { this.accountQuotas = accountQuotas; }

    public List<HoldingDto> getHoldings() { return holdings; }
    public void setHoldings(List<HoldingDto> holdings) { this.holdings = holdings; }

    public static class AccountQuotaDto {
        private String accountId;
        private String accountName;
        private String broker;
        private int quotaLimit;
        private int tradesUsed;
        private int tradesRemaining;

        public AccountQuotaDto() {}

        public AccountQuotaDto(String accountId, String accountName, String broker, int quotaLimit, int tradesUsed) {
            this.accountId = accountId;
            this.accountName = accountName;
            this.broker = broker;
            this.quotaLimit = quotaLimit;
            this.tradesUsed = tradesUsed;
            this.tradesRemaining = Math.max(0, quotaLimit - tradesUsed);
        }

        public String getAccountId() { return accountId; }
        public void setAccountId(String accountId) { this.accountId = accountId; }

        public String getAccountName() { return accountName; }
        public void setAccountName(String accountName) { this.accountName = accountName; }

        public String getBroker() { return broker; }
        public void setBroker(String broker) { this.broker = broker; }

        public int getQuotaLimit() { return quotaLimit; }
        public void setQuotaLimit(int quotaLimit) { this.quotaLimit = quotaLimit; }

        public int getTradesUsed() { return tradesUsed; }
        public void setTradesUsed(int tradesUsed) { this.tradesUsed = tradesUsed; }

        public int getTradesRemaining() { return tradesRemaining; }
        public void setTradesRemaining(int tradesRemaining) { this.tradesRemaining = tradesRemaining; }
    }

    public static class HoldingDto {
        private String symbol;
        private String stockName;
        private double totalQuantity;
        private double avgBuyPrice;
        private double totalInvested;
        private double realizedProfitLoss;

        private double currentPrice;
        private double currentValue;
        private double unrealizedProfitLoss;
        private double unrealizedProfitLossPct;

        public HoldingDto() {}

        public HoldingDto(String symbol, String stockName, double totalQuantity, double avgBuyPrice, double totalInvested, double realizedProfitLoss) {
            this.symbol = symbol;
            this.stockName = stockName;
            this.totalQuantity = totalQuantity;
            this.avgBuyPrice = avgBuyPrice;
            this.totalInvested = totalInvested;
            this.realizedProfitLoss = realizedProfitLoss;
            this.currentPrice = avgBuyPrice;
            this.currentValue = totalInvested;
            this.unrealizedProfitLoss = 0.0;
            this.unrealizedProfitLossPct = 0.0;
        }

        public String getSymbol() { return symbol; }
        public void setSymbol(String symbol) { this.symbol = symbol; }

        public String getStockName() { return stockName; }
        public void setStockName(String stockName) { this.stockName = stockName; }

        public double getTotalQuantity() { return totalQuantity; }
        public void setTotalQuantity(double totalQuantity) { this.totalQuantity = totalQuantity; }

        public double getAvgBuyPrice() { return avgBuyPrice; }
        public void setAvgBuyPrice(double avgBuyPrice) { this.avgBuyPrice = avgBuyPrice; }

        public double getTotalInvested() { return totalInvested; }
        public void setTotalInvested(double totalInvested) { this.totalInvested = totalInvested; }

        public double getRealizedProfitLoss() { return realizedProfitLoss; }
        public void setRealizedProfitLoss(double realizedProfitLoss) { this.realizedProfitLoss = realizedProfitLoss; }

        public double getCurrentPrice() { return currentPrice; }
        public void setCurrentPrice(double currentPrice) { this.currentPrice = currentPrice; }

        public double getCurrentValue() { return currentValue; }
        public void setCurrentValue(double currentValue) { this.currentValue = currentValue; }

        public double getUnrealizedProfitLoss() { return unrealizedProfitLoss; }
        public void setUnrealizedProfitLoss(double unrealizedProfitLoss) { this.unrealizedProfitLoss = unrealizedProfitLoss; }

        public double getUnrealizedProfitLossPct() { return unrealizedProfitLossPct; }
        public void setUnrealizedProfitLossPct(double unrealizedProfitLossPct) { this.unrealizedProfitLossPct = unrealizedProfitLossPct; }
    }
}
