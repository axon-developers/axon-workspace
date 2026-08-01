package com.axon.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.ArrayList;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class CreditCard {
    private String id;
    private String cardName;
    private String bank;
    private String last4;
    private String fullCardNumber; // Vault: full 16 digit number
    private String cvv;            // Vault: CVV
    private String cardHolder;
    private String expiryDate;
    private String cardType;
    private String gradientPreset;
    private String customColor;    // Auto-picked or user hex/gradient
    private double creditLimit;
    private int dueDay;        // e.g. 15th of the month
    private int statementDay;  // e.g. 25th of the month
    private double currentDue;
    private double minimumDue;
    private String cardColor;  // e.g. "bg-slate-900", "bg-blue-700"
    private String lastStatementMonth; // e.g. "2026-07"
    private List<PaymentRecord> payments = new ArrayList<>();
    private List<StatementRecord> monthlyStatements = new ArrayList<>();

    public CreditCard() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getCardName() { return cardName; }
    public void setCardName(String cardName) { this.cardName = cardName; }

    public String getBank() { return bank; }
    public void setBank(String bank) { this.bank = bank; }

    public String getLast4() { return last4; }
    public void setLast4(String last4) { this.last4 = last4; }

    public String getFullCardNumber() { return fullCardNumber; }
    public void setFullCardNumber(String fullCardNumber) { this.fullCardNumber = fullCardNumber; }

    public String getCvv() { return cvv; }
    public void setCvv(String cvv) { this.cvv = cvv; }

    public String getCardHolder() { return cardHolder; }
    public void setCardHolder(String cardHolder) { this.cardHolder = cardHolder; }

    public String getExpiryDate() { return expiryDate; }
    public void setExpiryDate(String expiryDate) { this.expiryDate = expiryDate; }

    public String getCardType() { return cardType; }
    public void setCardType(String cardType) { this.cardType = cardType; }

    public String getGradientPreset() { return gradientPreset; }
    public void setGradientPreset(String gradientPreset) { this.gradientPreset = gradientPreset; }

    public String getCustomColor() { return customColor; }
    public void setCustomColor(String customColor) { this.customColor = customColor; }

    public double getCreditLimit() { return creditLimit; }
    public void setCreditLimit(double creditLimit) { this.creditLimit = creditLimit; }

    public int getDueDay() { return dueDay; }
    public void setDueDay(int dueDay) { this.dueDay = dueDay; }

    public int getStatementDay() { return statementDay; }
    public void setStatementDay(int statementDay) { this.statementDay = statementDay; }

    public double getCurrentDue() { return currentDue; }
    public void setCurrentDue(double currentDue) { this.currentDue = currentDue; }

    public double getMinimumDue() { return minimumDue; }
    public void setMinimumDue(double minimumDue) { this.minimumDue = minimumDue; }

    public String getCardColor() { return cardColor; }
    public void setCardColor(String cardColor) { this.cardColor = cardColor; }

    public String getLastStatementMonth() { return lastStatementMonth; }
    public void setLastStatementMonth(String lastStatementMonth) { this.lastStatementMonth = lastStatementMonth; }

    public List<PaymentRecord> getPayments() { return payments; }
    public void setPayments(List<PaymentRecord> payments) { this.payments = payments; }

    public List<StatementRecord> getMonthlyStatements() { return monthlyStatements; }
    public void setMonthlyStatements(List<StatementRecord> monthlyStatements) { this.monthlyStatements = monthlyStatements; }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class PaymentRecord {
        private String id;
        private String paymentDate; // yyyy-MM-dd
        private double amount;
        private String note;
        private String monthKey; // e.g. "2026-07"

        public PaymentRecord() {}

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }

        public String getPaymentDate() { return paymentDate; }
        public void setPaymentDate(String paymentDate) { this.paymentDate = paymentDate; }

        public double getAmount() { return amount; }
        public void setAmount(double amount) { this.amount = amount; }

        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }

        public String getMonthKey() { return monthKey; }
        public void setMonthKey(String monthKey) { this.monthKey = monthKey; }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class StatementRecord {
        private String monthKey; // e.g. "2026-07"
        private double statementAmount;
        private double minimumDue;
        private String enteredDate;
        private boolean isZeroBill;

        public StatementRecord() {}

        public String getMonthKey() { return monthKey; }
        public void setMonthKey(String monthKey) { this.monthKey = monthKey; }

        public double getStatementAmount() { return statementAmount; }
        public void setStatementAmount(double statementAmount) { this.statementAmount = statementAmount; }

        public double getMinimumDue() { return minimumDue; }
        public void setMinimumDue(double minimumDue) { this.minimumDue = minimumDue; }

        public String getEnteredDate() { return enteredDate; }
        public void setEnteredDate(String enteredDate) { this.enteredDate = enteredDate; }

        public boolean isZeroBill() { return isZeroBill; }
        public void setZeroBill(boolean zeroBill) { isZeroBill = zeroBill; }
    }
}
