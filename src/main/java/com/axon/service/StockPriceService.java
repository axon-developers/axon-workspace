package com.axon.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class StockPriceService {

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final Map<String, PriceCacheEntry> priceCache = new ConcurrentHashMap<>();
    private static final long CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes cache

    public StockPriceService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
    }

    public static class StockPriceDto {
        private String symbol;
        private double price;
        private String currency;
        private String name;
        private boolean success;

        public StockPriceDto() {}

        public StockPriceDto(String symbol, double price, String currency, String name, boolean success) {
            this.symbol = symbol;
            this.price = price;
            this.currency = currency;
            this.name = name;
            this.success = success;
        }

        public String getSymbol() { return symbol; }
        public void setSymbol(String symbol) { this.symbol = symbol; }

        public double getPrice() { return price; }
        public void setPrice(double price) { this.price = price; }

        public String getCurrency() { return currency; }
        public void setCurrency(String currency) { this.currency = currency; }

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public boolean isSuccess() { return success; }
        public void setSuccess(boolean success) { this.success = success; }
    }

    private static class PriceCacheEntry {
        StockPriceDto data;
        long timestamp;

        PriceCacheEntry(StockPriceDto data) {
            this.data = data;
            this.timestamp = System.currentTimeMillis();
        }

        boolean isExpired() {
            return System.currentTimeMillis() - timestamp > CACHE_TTL_MS;
        }
    }

    public StockPriceDto getStockPrice(String rawSymbol) {
        if (rawSymbol == null || rawSymbol.trim().isEmpty()) {
            return new StockPriceDto("", 0.0, "USD", "", false);
        }

        String symbol = rawSymbol.trim().toUpperCase();

        // Check cache
        PriceCacheEntry cached = priceCache.get(symbol);
        if (cached != null && !cached.isExpired()) {
            return cached.data;
        }

        // Try Yahoo Finance API (with Indian ticker fallback suffix if needed)
        List<String> symbolsToTry = new ArrayList<>();
        symbolsToTry.add(symbol);
        if (!symbol.contains(".")) {
            symbolsToTry.add(symbol + ".NS"); // National Stock Exchange India
            symbolsToTry.add(symbol + ".BO"); // Bombay Stock Exchange India
        }

        for (String sym : symbolsToTry) {
            try {
                String url = "https://query1.finance.yahoo.com/v8/finance/chart/" + sym + "?interval=1d&range=1d";
                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
                        .timeout(Duration.ofSeconds(4))
                        .GET()
                        .build();

                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

                if (response.statusCode() == 200) {
                    JsonNode root = objectMapper.readTree(response.body());
                    JsonNode resultNode = root.path("chart").path("result");
                    if (resultNode.isArray() && resultNode.size() > 0) {
                        JsonNode meta = resultNode.get(0).path("meta");
                        double regularMarketPrice = meta.path("regularMarketPrice").asDouble(0.0);
                        String currency = meta.path("currency").asText("USD");
                        String shortName = meta.path("shortName").asText(symbol);

                        if (regularMarketPrice > 0) {
                            StockPriceDto dto = new StockPriceDto(symbol, regularMarketPrice, currency, shortName, true);
                            priceCache.put(symbol, new PriceCacheEntry(dto));
                            return dto;
                        }
                    }
                }
            } catch (Exception e) {
                // Log and try next symbol candidate
            }
        }

        // Fallback dummy price if network/fetch fails, so app never crashes
        StockPriceDto fallback = new StockPriceDto(symbol, 0.0, "USD", symbol, false);
        return fallback;
    }

    public Map<String, StockPriceDto> getBatchStockPrices(List<String> symbols) {
        Map<String, StockPriceDto> resultMap = new HashMap<>();
        if (symbols == null) return resultMap;

        for (String symbol : symbols) {
            if (symbol != null && !symbol.trim().isEmpty()) {
                resultMap.put(symbol.toUpperCase(), getStockPrice(symbol));
            }
        }
        return resultMap;
    }
}
