package com.axon.controller;

import com.axon.model.CreditCard;
import com.axon.service.StorageService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/cards")
@CrossOrigin(origins = "*")
public class CardController {

    private static final String MODULE_NAME = "cards";
    private static final String FILE_NAME = "cards.json";
    private final StorageService storageService;

    public CardController(StorageService storageService) {
        this.storageService = storageService;
    }

    @GetMapping
    public List<CreditCard> getCards() {
        return storageService.readList(MODULE_NAME, FILE_NAME, CreditCard.class);
    }

    @PostMapping
    public CreditCard saveCard(@RequestBody CreditCard card) {
        List<CreditCard> cards = getCards();
        if (card.getId() == null || card.getId().isEmpty()) {
            card.setId(UUID.randomUUID().toString());
            cards.add(card);
        } else {
            cards = cards.stream()
                    .map(c -> c.getId().equals(card.getId()) ? card : c)
                    .collect(Collectors.toList());
        }
        storageService.writeList(MODULE_NAME, FILE_NAME, cards);
        return card;
    }

    @DeleteMapping("/{id}")
    public void deleteCard(@PathVariable String id) {
        List<CreditCard> cards = getCards();
        cards = cards.stream()
                .filter(c -> !c.getId().equals(id))
                .collect(Collectors.toList());
        storageService.writeList(MODULE_NAME, FILE_NAME, cards);
    }

    @PostMapping("/{id}/payments")
    public CreditCard addPayment(@PathVariable String id, @RequestBody CreditCard.PaymentRecord payment) {
        List<CreditCard> cards = getCards();
        CreditCard targetCard = null;

        for (CreditCard card : cards) {
            if (card.getId().equals(id)) {
                if (payment.getId() == null || payment.getId().isEmpty()) {
                    payment.setId(UUID.randomUUID().toString());
                }
                card.getPayments().add(0, payment); // Prepend payment
                // Update due balance
                double remainingDue = Math.max(0, card.getCurrentDue() - payment.getAmount());
                card.setCurrentDue(remainingDue);
                if (remainingDue == 0) {
                    card.setMinimumDue(0);
                } else {
                    card.setMinimumDue(Math.max(0, card.getMinimumDue() - payment.getAmount()));
                }
                targetCard = card;
                break;
            }
        }

        if (targetCard != null) {
            storageService.writeList(MODULE_NAME, FILE_NAME, cards);
            return targetCard;
        } else {
            throw new RuntimeException("Card not found with ID: " + id);
        }
    }

    @GetMapping("/due-soon")
    public List<java.util.Map<String, Object>> getBillsDueSoon() {
        List<CreditCard> cards = getCards();
        java.time.LocalDate today = java.time.LocalDate.now();
        int currentDay = today.getDayOfMonth();
        int daysInMonth = today.lengthOfMonth();

        List<java.util.Map<String, Object>> result = new java.util.ArrayList<>();

        for (CreditCard card : cards) {
            if (card.getCurrentDue() > 0 && card.getDueDay() > 0) {
                int dueDay = card.getDueDay();
                int daysLeft;
                if (dueDay >= currentDay) {
                    daysLeft = dueDay - currentDay;
                } else {
                    daysLeft = (daysInMonth - currentDay) + dueDay;
                }

                if (daysLeft <= 14) { // Lookahead 14 days
                    java.util.Map<String, Object> map = new java.util.HashMap<>();
                    map.put("id", card.getId());
                    map.put("cardName", card.getCardName());
                    map.put("bank", card.getBank());
                    map.put("last4", card.getLast4());
                    map.put("currentDue", card.getCurrentDue());
                    map.put("minimumDue", card.getMinimumDue());
                    map.put("dueDay", dueDay);
                    map.put("daysLeft", daysLeft);
                    map.put("cardColor", card.getCardColor());
                    result.add(map);
                }
            }
        }

        result.sort((a, b) -> Integer.compare((int) a.get("daysLeft"), (int) b.get("daysLeft")));
        return result;
    }
}
