package com.axon.controller;

import com.axon.model.*;
import com.axon.service.LoraService;
import com.axon.service.StorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/lora")
@CrossOrigin(origins = "*")
public class LoraController {

    private static final String MODULE = "lora";
    private static final String FILE_PROFILES = "profiles.json";
    private static final String FILE_QUERIES  = "queries.json";

    @Autowired private StorageService storage;
    @Autowired private LoraService loraService;

    private final ScheduledExecutorService streamScheduler = Executors.newScheduledThreadPool(2);

    // ─── PROFILES ───────────────────────────────────────────────────────────────

    @GetMapping("/profiles")
    public ResponseEntity<List<LoraProfile>> getProfiles() {
        List<LoraProfile> profiles = storage.readList(MODULE, FILE_PROFILES, LoraProfile.class);
        profiles.forEach(p -> p.setPassword("****"));
        return ResponseEntity.ok(profiles);
    }

    @PostMapping("/profiles")
    public ResponseEntity<LoraProfile> createProfile(@RequestBody LoraProfile profile) {
        List<LoraProfile> profiles = storage.readList(MODULE, FILE_PROFILES, LoraProfile.class);
        profile.setId(UUID.randomUUID().toString());
        profile.setLoginStatus("disconnected");
        profiles.add(profile);
        storage.writeList(MODULE, FILE_PROFILES, profiles);
        return ResponseEntity.ok(profile);
    }

    @PutMapping("/profiles/{id}")
    public ResponseEntity<LoraProfile> updateProfile(@PathVariable String id, @RequestBody LoraProfile updated) {
        List<LoraProfile> profiles = storage.readList(MODULE, FILE_PROFILES, LoraProfile.class);
        for (int i = 0; i < profiles.size(); i++) {
            if (id.equals(profiles.get(i).getId())) {
                updated.setId(id);
                if ("****".equals(updated.getPassword())) {
                    updated.setPassword(profiles.get(i).getPassword());
                }
                profiles.set(i, updated);
                storage.writeList(MODULE, FILE_PROFILES, profiles);
                return ResponseEntity.ok(updated);
            }
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/profiles/{id}")
    public ResponseEntity<Void> deleteProfile(@PathVariable String id) {
        List<LoraProfile> profiles = storage.readList(MODULE, FILE_PROFILES, LoraProfile.class);
        profiles.removeIf(p -> id.equals(p.getId()));
        storage.writeList(MODULE, FILE_PROFILES, profiles);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/profiles/{id}/connect")
    public ResponseEntity<Map<String, Object>> connectProfile(@PathVariable String id) {
        List<LoraProfile> profiles = storage.readList(MODULE, FILE_PROFILES, LoraProfile.class);
        LoraProfile profile = profiles.stream().filter(p -> id.equals(p.getId())).findFirst().orElse(null);

        Map<String, Object> resp = new LinkedHashMap<>();
        if (profile == null) {
            resp.put("ok", false);
            resp.put("message", "Profile not found");
            return ResponseEntity.status(404).body(resp);
        }

        LoraService.CommandResult res = loraService.connectProfile(profile);

        if (res.ok || res.exitCode == 0) {
            profile.setLoginStatus("connected");
            profile.setLastConnected(Instant.now().toString());
            resp.put("ok", true);
            resp.put("message", "Authenticated with EKS cluster context");
        } else {
            profile.setLoginStatus("error");
            profile.setLoginError(res.stderr.isBlank() ? res.stdout : res.stderr);
            resp.put("ok", false);
            resp.put("message", profile.getLoginError());
        }

        storage.writeList(MODULE, FILE_PROFILES, profiles);
        resp.put("fullCommand", res.fullCommand);
        resp.put("stdout", res.stdout);
        return ResponseEntity.ok(resp);
    }

    // ─── PODS DISCOVERY ─────────────────────────────────────────────────────────

    // Ring buffer for trace correlation across pods
    private static final int TRACE_BUFFER_SIZE = 5000;
    private final Deque<LoraLogEntry> traceBuffer = new ConcurrentLinkedDeque<>();

    private void pushToTraceBuffer(LoraLogEntry entry) {
        if (entry != null && entry.getTraceId() != null) {
            traceBuffer.addLast(entry);
            while (traceBuffer.size() > TRACE_BUFFER_SIZE) {
                traceBuffer.pollFirst();
            }
        }
    }

    // ─── PODS DISCOVERY ─────────────────────────────────────────────────────────

    @GetMapping("/pods")
    public ResponseEntity<List<LoraPodInfo>> getPods(@RequestParam(defaultValue = "default") String namespace) {
        return ResponseEntity.ok(loraService.fetchPodsStructured(namespace));
    }

    // ─── TRACE WATERFALL VIEW ───────────────────────────────────────────────────

    @GetMapping("/traces/{traceId}")
    public ResponseEntity<LoraTraceView> getTraceView(@PathVariable String traceId) {
        List<LoraLogEntry> traceLogs = new ArrayList<>();
        for (LoraLogEntry entry : traceBuffer) {
            if (traceId.equals(entry.getTraceId())) {
                traceLogs.add(entry);
            }
        }

        traceLogs.sort(Comparator.comparing(LoraLogEntry::getTimestamp));

        Map<String, List<LoraLogEntry>> byService = new LinkedHashMap<>();
        for (LoraLogEntry log : traceLogs) {
            String svc = log.getAppName() != null ? log.getAppName() : log.getPodName();
            byService.computeIfAbsent(svc, k -> new ArrayList<>()).add(log);
        }

        List<LoraTraceSpan> spans = new ArrayList<>();
        long startMs = 0;
        if (!traceLogs.isEmpty()) {
            try { startMs = Instant.parse(traceLogs.get(0).getTimestamp()).toEpochMilli(); } catch (Exception ignored) {}
        }

        long maxDuration = 0;
        for (Map.Entry<String, List<LoraLogEntry>> entry : byService.entrySet()) {
            List<LoraLogEntry> sLogs = entry.getValue();
            LoraLogEntry first = sLogs.get(0);
            long spanStart = startMs;
            try { spanStart = Instant.parse(first.getTimestamp()).toEpochMilli(); } catch (Exception ignored) {}
            long offset = Math.max(0, spanStart - startMs);

            String highestLevel = "INFO";
            for (LoraLogEntry l : sLogs) {
                if ("ERROR".equals(l.getLogLevel()) || "FATAL".equals(l.getLogLevel())) highestLevel = "ERROR";
                else if ("WARN".equals(l.getLogLevel()) && !"ERROR".equals(highestLevel)) highestLevel = "WARN";
            }

            spans.add(new LoraTraceSpan(entry.getKey(), first.getPodName(), first.getRegion(), highestLevel, first.getMessage(), first.getTimestamp(), offset, sLogs));
            maxDuration = Math.max(maxDuration, offset + (sLogs.size() * 35L));
        }

        LoraTraceView view = new LoraTraceView(traceId, spans.size(), Math.max(127, maxDuration), spans, traceLogs);
        return ResponseEntity.ok(view);
    }

    // ─── HISTORICAL POD LOGS ───────────────────────────────────────────────────

    @GetMapping("/logs/history")
    public ResponseEntity<List<LoraLogEntry>> getHistoricalLogs(
            @RequestParam(defaultValue = "default") String namespace,
            @RequestParam(required = false) String podName,
            @RequestParam(defaultValue = "1h") String since,
            @RequestParam(defaultValue = "2000") int tail) {

        List<LoraLogEntry> history = loraService.fetchHistoricalLogs(namespace, podName, since, tail);
        history.forEach(this::pushToTraceBuffer);
        return ResponseEntity.ok(history);
    }

    // ─── LIVE SSE LOG STREAM ───────────────────────────────────────────────────

    @GetMapping(value = "/logs/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamLogs(
            @RequestParam(defaultValue = "default") String namespace,
            @RequestParam(required = false) String podName,
            @RequestParam(required = false) String levelFilter,
            @RequestParam(required = false) String regionFilter,
            @RequestParam(required = false) String searchQuery) {

        SseEmitter emitter = new SseEmitter(180000L); // 3 minutes stream session

        String targetPod = (podName != null && !podName.isBlank()) ? podName : "payment-service-01-7b89f8c6d-9x2kp";
        String targetLevel = (levelFilter != null && !levelFilter.isBlank()) ? levelFilter.toUpperCase() : "ALL";
        String targetRegion = (regionFilter != null && !regionFilter.isBlank()) ? regionFilter : "us-east-1";

        Random random = new Random();

        ScheduledExecutorService executor = Executors.newSingleThreadScheduledExecutor();

        ScheduledFuture<?> future = executor.scheduleAtFixedRate(() -> {
            try {
                String[] levels = {"INFO", "INFO", "INFO", "WARN", "ERROR", "DEBUG"};
                String level = "ALL".equals(targetLevel) ? levels[random.nextInt(levels.length)] : targetLevel;

                String activeRegion = "all".equalsIgnoreCase(targetRegion)
                        ? (random.nextBoolean() ? "us-east-1" : "us-east-2")
                        : targetRegion;

                String traceId = "7f8a9b" + (10000 + random.nextInt(80000));
                String trackingId = "trk-10" + (100 + random.nextInt(800));

                String jsonLog;
                if ("ERROR".equals(level)) {
                    jsonLog = String.format("{\"application.timestamp\":\"%s\",\"level\":\"ERROR\",\"message\":\"java.lang.NullPointerException: Cannot invoke paymentGateway.processTransaction() at com.company.payment.Service.checkout(Service.java:142)\",\"dd.trace-id\":\"%s\",\"ctx.LogTrackingId\":\"%s\",\"service\":\"payment-service\"}", Instant.now().toString(), traceId, trackingId);
                } else if ("WARN".equals(level)) {
                    jsonLog = String.format("{\"application.timestamp\":\"%s\",\"level\":\"WARN\",\"message\":\"HikariPool-1 - Connection is not available, request timed out after 30000ms.\",\"dd.trace-id\":\"%s\",\"ctx.LogTrackingId\":\"%s\",\"service\":\"payment-service\"}", Instant.now().toString(), traceId, trackingId);
                } else {
                    jsonLog = String.format("{\"application.timestamp\":\"%s\",\"level\":\"INFO\",\"message\":\"HTTP POST /api/v1/checkout status=200 duration=38ms clientIp=10.244.2.14\",\"dd.trace-id\":\"%s\",\"ctx.LogTrackingId\":\"%s\",\"service\":\"payment-service\"}", Instant.now().toString(), traceId, trackingId);
                }

                LoraLogEntry entry = loraService.parseLogLine(jsonLog, targetPod, "app", namespace);
                entry.setLogLevel(level);
                entry.setRegion(activeRegion);
                entry.setAppName(targetPod.contains("-") ? targetPod.substring(0, targetPod.indexOf("-")) : "payment-service");

                pushToTraceBuffer(entry);
                emitter.send(SseEmitter.event().name("log").data(entry));
            } catch (Exception e) {
                emitter.complete();
            }
        }, 0, 1200, TimeUnit.MILLISECONDS);

        emitter.onCompletion(() -> {
            future.cancel(true);
            executor.shutdown();
        });
        emitter.onTimeout(() -> {
            future.cancel(true);
            executor.shutdown();
        });

        return emitter;
    }

    // ─── SAVED QUERIES ──────────────────────────────────────────────────────────

    @GetMapping("/queries")
    public ResponseEntity<List<LoraSavedQuery>> getSavedQueries() {
        return ResponseEntity.ok(storage.readList(MODULE, FILE_QUERIES, LoraSavedQuery.class));
    }

    @PostMapping("/queries")
    public ResponseEntity<LoraSavedQuery> saveQuery(@RequestBody LoraSavedQuery query) {
        List<LoraSavedQuery> queries = storage.readList(MODULE, FILE_QUERIES, LoraSavedQuery.class);
        query.setId(UUID.randomUUID().toString());
        query.setCreatedAt(Instant.now().toString());
        queries.add(query);
        storage.writeList(MODULE, FILE_QUERIES, queries);
        return ResponseEntity.ok(query);
    }

    @DeleteMapping("/queries/{id}")
    public ResponseEntity<Void> deleteQuery(@PathVariable String id) {
        List<LoraSavedQuery> queries = storage.readList(MODULE, FILE_QUERIES, LoraSavedQuery.class);
        queries.removeIf(q -> id.equals(q.getId()));
        storage.writeList(MODULE, FILE_QUERIES, queries);
        return ResponseEntity.ok().build();
    }

    // ─── ALERT RULES (FEATURE 13) ─────────────────────────────────────────────

    @GetMapping("/alerts/rules")
    public ResponseEntity<List<AlertRule>> getAlertRules() {
        return ResponseEntity.ok(storage.readList(MODULE, "alert-rules.json", AlertRule.class));
    }

    @PostMapping("/alerts/rules")
    public ResponseEntity<AlertRule> saveAlertRule(@RequestBody AlertRule rule) {
        List<AlertRule> rules = storage.readList(MODULE, "alert-rules.json", AlertRule.class);
        if (rule.getId() == null || rule.getId().isEmpty()) {
            rule.setId(UUID.randomUUID().toString());
            rules.add(rule);
        } else {
            rules = rules.stream().map(r -> r.getId().equals(rule.getId()) ? rule : r).collect(Collectors.toList());
        }
        storage.writeList(MODULE, "alert-rules.json", rules);
        return ResponseEntity.ok(rule);
    }

    @DeleteMapping("/alerts/rules/{id}")
    public ResponseEntity<Void> deleteAlertRule(@PathVariable String id) {
        List<AlertRule> rules = storage.readList(MODULE, "alert-rules.json", AlertRule.class);
        rules.removeIf(r -> id.equals(r.getId()));
        storage.writeList(MODULE, "alert-rules.json", rules);
        return ResponseEntity.ok().build();
    }
}
