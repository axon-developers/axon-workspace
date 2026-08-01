package com.axon.controller;

import com.axon.model.CreditCard;
import com.axon.model.Note;
import com.axon.model.StockTrade;
import com.axon.model.Task;
import com.axon.service.StorageService;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/search")
@CrossOrigin(origins = "*")
public class SearchController {

    private final StorageService storageService;

    public SearchController(StorageService storageService) {
        this.storageService = storageService;
    }

    public static class SearchResultDto {
        private String category; // "module", "todo", "notes", "stocks", "cards"
        private String title;
        private String subtitle;
        private String targetTab;
        private String itemId;

        public SearchResultDto() {}

        public SearchResultDto(String category, String title, String subtitle, String targetTab, String itemId) {
            this.category = category;
            this.title = title;
            this.subtitle = subtitle;
            this.targetTab = targetTab;
            this.itemId = itemId;
        }

        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }

        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }

        public String getSubtitle() { return subtitle; }
        public void setSubtitle(String subtitle) { this.subtitle = subtitle; }

        public String getTargetTab() { return targetTab; }
        public void setTargetTab(String targetTab) { this.targetTab = targetTab; }

        public String getItemId() { return itemId; }
        public void setItemId(String itemId) { this.itemId = itemId; }
    }

    @GetMapping
    public List<SearchResultDto> searchAll(@RequestParam(name = "q", defaultValue = "") String query) {
        List<SearchResultDto> results = new ArrayList<>();
        if (query == null || query.trim().isEmpty()) {
            return results;
        }

        String q = query.trim().toLowerCase();

        // 1. Todo Tasks
        List<Task> tasks = storageService.readList("todo", "tasks.json", Task.class);
        for (Task task : tasks) {
            if ((task.getTitle() != null && task.getTitle().toLowerCase().contains(q)) ||
                (task.getDescription() != null && task.getDescription().toLowerCase().contains(q))) {
                results.add(new SearchResultDto(
                        "Task",
                        task.getTitle(),
                        task.getDueDate() != null ? "Due: " + task.getDueDate() : "Todo List",
                        "todo",
                        task.getId()
                ));
            }
        }

        // 2. Notes
        List<Note> notes = storageService.readList("notes", "notes.json", Note.class);
        for (Note note : notes) {
            if ((note.getTitle() != null && note.getTitle().toLowerCase().contains(q)) ||
                (note.getContent() != null && note.getContent().toLowerCase().contains(q))) {
                results.add(new SearchResultDto(
                        "Note",
                        note.getTitle(),
                        note.getNotebook() != null ? "Notebook: " + note.getNotebook() : "Notes",
                        "notes",
                        note.getId()
                ));
            }
        }

        // 3. Stock Trades
        List<StockTrade> trades = storageService.readList("stocks", "trades.json", StockTrade.class);
        for (StockTrade trade : trades) {
            if ((trade.getSymbol() != null && trade.getSymbol().toLowerCase().contains(q)) ||
                (trade.getStockName() != null && trade.getStockName().toLowerCase().contains(q)) ||
                (trade.getNotes() != null && trade.getNotes().toLowerCase().contains(q))) {
                results.add(new SearchResultDto(
                        "Stock",
                        trade.getSymbol() + " (" + trade.getType() + ")",
                        "$" + trade.getPrice() + " x " + trade.getQuantity() + " shares",
                        "stocks",
                        trade.getId()
                ));
            }
        }

        // 4. Credit Cards
        List<CreditCard> cards = storageService.readList("cards", "cards.json", CreditCard.class);
        for (CreditCard card : cards) {
            if ((card.getCardName() != null && card.getCardName().toLowerCase().contains(q)) ||
                (card.getBank() != null && card.getBank().toLowerCase().contains(q))) {
                results.add(new SearchResultDto(
                        "Credit Card",
                        card.getCardName() + " (" + card.getBank() + ")",
                        "Ending in " + (card.getLast4() != null ? card.getLast4() : "****"),
                        "cards",
                        card.getId()
                ));
            }
        }

        // Limit results to 15
        if (results.size() > 15) {
            return results.subList(0, 15);
        }
        return results;
    }
}
