package com.axon.controller;

import com.axon.model.StockAccount;
import com.axon.model.StockTrade;
import com.axon.model.StockSummaryDto;
import com.axon.service.StockPriceService;
import com.axon.service.StorageService;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/stocks")
@CrossOrigin(origins = "*")
public class StockController {

    private static final String MODULE_NAME = "stocks";
    private static final String ACCOUNTS_FILE = "accounts.json";
    private static final String TRADES_FILE = "trades.json";

    private final StorageService storageService;
    private final StockPriceService stockPriceService;

    public StockController(StorageService storageService, StockPriceService stockPriceService) {
        this.storageService = storageService;
        this.stockPriceService = stockPriceService;
    }

    @GetMapping("/price/{symbol}")
    public StockPriceService.StockPriceDto getPrice(@PathVariable String symbol) {
        return stockPriceService.getStockPrice(symbol);
    }

    // ================= ACCOUNTS =================

    @GetMapping("/accounts")
    public List<StockAccount> getAccounts() {
        List<StockAccount> accounts = storageService.readList(MODULE_NAME, ACCOUNTS_FILE, StockAccount.class);
        if (accounts.isEmpty()) {
            // Seed default 2 accounts as requested by user (30 trades quota each)
            StockAccount acc1 = new StockAccount(UUID.randomUUID().toString(), "Primary Trading Account", "Zerodha", "ACC-001", 30, "bg-blue-600");
            StockAccount acc2 = new StockAccount(UUID.randomUUID().toString(), "Secondary Trading Account", "Groww", "ACC-002", 30, "bg-emerald-600");
            accounts = Arrays.asList(acc1, acc2);
            storageService.writeList(MODULE_NAME, ACCOUNTS_FILE, accounts);
        }
        return accounts;
    }

    @PostMapping("/accounts")
    public StockAccount saveAccount(@RequestBody StockAccount account) {
        List<StockAccount> accounts = getAccounts();
        if (account.getId() == null || account.getId().trim().isEmpty()) {
            account.setId(UUID.randomUUID().toString());
            accounts = new ArrayList<>(accounts);
            accounts.add(account);
        } else {
            accounts = accounts.stream()
                    .map(a -> a.getId().equals(account.getId()) ? account : a)
                    .collect(Collectors.toList());
        }
        storageService.writeList(MODULE_NAME, ACCOUNTS_FILE, accounts);
        return account;
    }

    @DeleteMapping("/accounts/{id}")
    public void deleteAccount(@PathVariable String id) {
        List<StockAccount> accounts = getAccounts().stream()
                .filter(a -> !a.getId().equals(id))
                .collect(Collectors.toList());
        storageService.writeList(MODULE_NAME, ACCOUNTS_FILE, accounts);
    }

    // ================= TRADES =================

    @GetMapping("/trades")
    public List<StockTrade> getTrades(@RequestParam(required = false) String quarter,
                                      @RequestParam(required = false) String accountId) {
        List<StockTrade> trades = storageService.readList(MODULE_NAME, TRADES_FILE, StockTrade.class);
        
        return trades.stream()
                .filter(t -> quarter == null || quarter.trim().isEmpty() || quarter.equalsIgnoreCase(t.getQuarter()))
                .filter(t -> accountId == null || accountId.trim().isEmpty() || accountId.equals(t.getAccountId()))
                .sorted((a, b) -> {
                    if (a.getTradeDate() == null) return 1;
                    if (b.getTradeDate() == null) return -1;
                    return b.getTradeDate().compareTo(a.getTradeDate()); // Descending by date
                })
                .collect(Collectors.toList());
    }

    @PostMapping("/trades")
    public StockTrade saveTrade(@RequestBody StockTrade trade) {
        List<StockTrade> trades = storageService.readList(MODULE_NAME, TRADES_FILE, StockTrade.class);
        
        // Ensure trade date is set
        if (trade.getTradeDate() == null || trade.getTradeDate().trim().isEmpty()) {
            trade.setTradeDate(LocalDate.now().toString());
        }
        
        // Ensure quarter & totals are computed
        trade.setQuarter(StockTrade.computeQuarterFromDate(trade.getTradeDate()));
        trade.setTotalAmount(trade.getQuantity() * trade.getPrice());

        // Resolve account name if missing
        if (trade.getAccountId() != null) {
            getAccounts().stream()
                    .filter(acc -> acc.getId().equals(trade.getAccountId()))
                    .findFirst()
                    .ifPresent(acc -> trade.setAccountName(acc.getName()));
        }

        if (trade.getId() == null || trade.getId().trim().isEmpty()) {
            trade.setId(UUID.randomUUID().toString());
            trades = new ArrayList<>(trades);
            trades.add(0, trade); // Prepend new trade
        } else {
            trades = trades.stream()
                    .map(t -> t.getId().equals(trade.getId()) ? trade : t)
                    .collect(Collectors.toList());
        }

        storageService.writeList(MODULE_NAME, TRADES_FILE, trades);
        return trade;
    }

    @DeleteMapping("/trades/{id}")
    public void deleteTrade(@PathVariable String id) {
        List<StockTrade> trades = storageService.readList(MODULE_NAME, TRADES_FILE, StockTrade.class).stream()
                .filter(t -> !t.getId().equals(id))
                .collect(Collectors.toList());
        storageService.writeList(MODULE_NAME, TRADES_FILE, trades);
    }

    // ================= SUMMARY & QUOTA METRICS =================

    @GetMapping("/summary")
    public StockSummaryDto getSummary(@RequestParam(required = false) String quarter) {
        String targetQuarter = (quarter != null && !quarter.trim().isEmpty()) 
                ? quarter 
                : getCurrentQuarterString();

        List<StockAccount> accounts = getAccounts();
        List<StockTrade> allTrades = storageService.readList(MODULE_NAME, TRADES_FILE, StockTrade.class);

        // Filter trades for selected quarter
        List<StockTrade> quarterTrades = allTrades.stream()
                .filter(t -> targetQuarter.equalsIgnoreCase(t.getQuarter()))
                .collect(Collectors.toList());

        StockSummaryDto summary = new StockSummaryDto();
        summary.setSelectedQuarter(targetQuarter);

        int totalAllowed = 0;
        int totalUsed = quarterTrades.size();

        List<StockSummaryDto.AccountQuotaDto> quotaDtos = new ArrayList<>();
        for (StockAccount acc : accounts) {
            int accLimit = acc.getQuarterlyQuota();
            int accUsed = (int) quarterTrades.stream()
                    .filter(t -> acc.getId().equals(t.getAccountId()))
                    .count();
            totalAllowed += accLimit;
            quotaDtos.add(new StockSummaryDto.AccountQuotaDto(
                    acc.getId(), acc.getName(), acc.getBroker(), accLimit, accUsed));
        }

        summary.setTotalTradesAllowed(totalAllowed);
        summary.setTotalTradesUsed(totalUsed);
        summary.setTotalTradesRemaining(Math.max(0, totalAllowed - totalUsed));
        summary.setAccountQuotas(quotaDtos);

        // Compute Holdings position across all historical trades
        Map<String, HoldingTracker> trackerMap = new HashMap<>();
        for (StockTrade trade : allTrades) {
            String symbol = trade.getSymbol() != null ? trade.getSymbol().toUpperCase() : "UNKNOWN";
            HoldingTracker tracker = trackerMap.computeIfAbsent(symbol, s -> new HoldingTracker(s, trade.getStockName()));
            
            if ("BUY".equalsIgnoreCase(trade.getType())) {
                tracker.addBuy(trade.getQuantity(), trade.getPrice());
            } else if ("SELL".equalsIgnoreCase(trade.getType())) {
                tracker.addSell(trade.getQuantity(), trade.getPrice());
            }
        }

        List<StockSummaryDto.HoldingDto> holdings = trackerMap.values().stream()
                .filter(ht -> ht.totalQty > 0 || ht.realizedPnL != 0)
                .map(ht -> {
                    StockSummaryDto.HoldingDto dto = ht.toHoldingDto();
                    if (dto.getTotalQuantity() > 0) {
                        StockPriceService.StockPriceDto livePrice = stockPriceService.getStockPrice(dto.getSymbol());
                        if (livePrice.isSuccess() && livePrice.getPrice() > 0) {
                            dto.setCurrentPrice(livePrice.getPrice());
                            double currentVal = dto.getTotalQuantity() * livePrice.getPrice();
                            dto.setCurrentValue(currentVal);
                            double unPnL = currentVal - dto.getTotalInvested();
                            dto.setUnrealizedProfitLoss(unPnL);
                            double pct = dto.getTotalInvested() > 0 ? (unPnL / dto.getTotalInvested()) * 100.0 : 0.0;
                            dto.setUnrealizedProfitLossPct(pct);
                        } else {
                            dto.setCurrentPrice(dto.getAvgBuyPrice());
                            dto.setCurrentValue(dto.getTotalInvested());
                            dto.setUnrealizedProfitLoss(0.0);
                            dto.setUnrealizedProfitLossPct(0.0);
                        }
                    }
                    return dto;
                })
                .sorted(Comparator.comparing(StockSummaryDto.HoldingDto::getSymbol))
                .collect(Collectors.toList());

        summary.setHoldings(holdings);
        return summary;
    }

    private String getCurrentQuarterString() {
        LocalDate now = LocalDate.now();
        int q = (now.getMonthValue() - 1) / 3 + 1;
        return now.getYear() + "-Q" + q;
    }

    private static class HoldingTracker {
        String symbol;
        String stockName;
        double totalQty = 0;
        double totalInvested = 0;
        double realizedPnL = 0;

        HoldingTracker(String symbol, String stockName) {
            this.symbol = symbol;
            this.stockName = stockName != null ? stockName : symbol;
        }

        void addBuy(double qty, double price) {
            this.totalQty += qty;
            this.totalInvested += (qty * price);
        }

        void addSell(double qty, double price) {
            double avgBuyPrice = totalQty > 0 ? (totalInvested / totalQty) : price;
            double sellAmount = qty * price;
            double costBasis = qty * avgBuyPrice;
            this.realizedPnL += (sellAmount - costBasis);
            
            this.totalQty = Math.max(0, this.totalQty - qty);
            this.totalInvested = Math.max(0, this.totalInvested - costBasis);
        }

        StockSummaryDto.HoldingDto toHoldingDto() {
            double avgBuy = totalQty > 0 ? (totalInvested / totalQty) : 0.0;
            return new StockSummaryDto.HoldingDto(symbol, stockName, totalQty, avgBuy, totalInvested, realizedPnL);
        }
    }
}
