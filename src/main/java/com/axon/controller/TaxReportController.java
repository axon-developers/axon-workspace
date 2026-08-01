package com.axon.controller;

import com.axon.model.StockTrade;
import com.axon.service.StorageService;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/stocks/tax-report")
@CrossOrigin(origins = "*")
public class TaxReportController {

    private final StorageService storageService;

    public TaxReportController(StorageService storageService) {
        this.storageService = storageService;
    }

    public static class RealizedGainDto {
        private String symbol;
        private String sellDate;
        private double quantity;
        private double sellPrice;
        private double totalProceeds;
        private double costBasis;
        private double gainLoss;
        private String holdingType; // "SHORT_TERM" (< 365 days) or "LONG_TERM" (>= 365 days)

        public RealizedGainDto() {}

        public RealizedGainDto(String symbol, String sellDate, double quantity, double sellPrice, double totalProceeds, double costBasis, double gainLoss, String holdingType) {
            this.symbol = symbol;
            this.sellDate = sellDate;
            this.quantity = quantity;
            this.sellPrice = sellPrice;
            this.totalProceeds = totalProceeds;
            this.costBasis = costBasis;
            this.gainLoss = gainLoss;
            this.holdingType = holdingType;
        }

        public String getSymbol() { return symbol; }
        public String getSellDate() { return sellDate; }
        public double getQuantity() { return quantity; }
        public double getSellPrice() { return sellPrice; }
        public double getTotalProceeds() { return totalProceeds; }
        public double getCostBasis() { return costBasis; }
        public double getGainLoss() { return gainLoss; }
        public String getHoldingType() { return holdingType; }
    }

    @GetMapping
    public Map<String, Object> getTaxReport() {
        List<StockTrade> allTrades = storageService.readList("stocks", "trades.json", StockTrade.class);
        
        // Sort chronologically ascending
        allTrades.sort(Comparator.comparing(t -> t.getTradeDate() != null ? t.getTradeDate() : "1970-01-01"));

        Map<String, List<StockTrade>> buyLotsBySymbol = new HashMap<>();
        List<RealizedGainDto> realizedGains = new ArrayList<>();

        double totalShortTermGain = 0;
        double totalLongTermGain = 0;

        for (StockTrade trade : allTrades) {
            String symbol = trade.getSymbol() != null ? trade.getSymbol().toUpperCase() : "UNKNOWN";
            if ("BUY".equalsIgnoreCase(trade.getType())) {
                buyLotsBySymbol.computeIfAbsent(symbol, s -> new ArrayList<>()).add(trade);
            } else if ("SELL".equalsIgnoreCase(trade.getType())) {
                double sellQty = trade.getQuantity();
                double sellPrice = trade.getPrice();
                String sellDateStr = trade.getTradeDate();
                LocalDate sellDate = LocalDate.parse(sellDateStr != null ? sellDateStr : LocalDate.now().toString());

                List<StockTrade> buyPool = buyLotsBySymbol.getOrDefault(symbol, new ArrayList<>());

                while (sellQty > 0 && !buyPool.isEmpty()) {
                    StockTrade oldestBuy = buyPool.get(0);
                    double matchQty = Math.min(sellQty, oldestBuy.getQuantity());

                    double proceeds = matchQty * sellPrice;
                    double costBasis = matchQty * oldestBuy.getPrice();
                    double gain = proceeds - costBasis;

                    LocalDate buyDate = LocalDate.parse(oldestBuy.getTradeDate() != null ? oldestBuy.getTradeDate() : "2020-01-01");
                    long daysHeld = ChronoUnit.DAYS.between(buyDate, sellDate);
                    String term = daysHeld >= 365 ? "LONG_TERM" : "SHORT_TERM";

                    if ("LONG_TERM".equals(term)) {
                        totalLongTermGain += gain;
                    } else {
                        totalShortTermGain += gain;
                    }

                    realizedGains.add(new RealizedGainDto(
                            symbol, sellDateStr, matchQty, sellPrice, proceeds, costBasis, gain, term
                    ));

                    sellQty -= matchQty;
                    oldestBuy.setQuantity(oldestBuy.getQuantity() - matchQty);
                    if (oldestBuy.getQuantity() <= 0) {
                        buyPool.remove(0);
                    }
                }
            }
        }

        Map<String, Object> response = new HashMap<>();
        response.put("realizedGains", realizedGains);
        response.put("totalShortTermGain", Math.round(totalShortTermGain * 100.0) / 100.0);
        response.put("totalLongTermGain", Math.round(totalLongTermGain * 100.0) / 100.0);
        response.put("totalNetGain", Math.round((totalShortTermGain + totalLongTermGain) * 100.0) / 100.0);

        return response;
    }
}
