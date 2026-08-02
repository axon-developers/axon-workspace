package com.axon.controller;

import com.axon.model.*;
import com.axon.service.StorageService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

import com.axon.util.SslUtils;

@RestController
@RequestMapping("/api/mreq")
@CrossOrigin(origins = "*")
public class MReqController {

    private static final String MODULE_NAME = "mreq";
    private static final String SETS_FILE = "sets.json";
    private static final String HISTORY_FILE = "history.json";
    private static final String OAUTH_FILE = "oauth_profiles.json";
    private static final String CSV_TEMPLATES_FILE = "csv_templates.json";

    private final StorageService storageService;
    private final HttpClient defaultHttpClient;

    public MReqController(StorageService storageService) {
        this.storageService = storageService;
        this.defaultHttpClient = SslUtils.createHttpClient(false);
    }

    private boolean isGlobalSslDisabled() {
        Settings settings = storageService.readObject("settings", "settings.json", Settings.class, new Settings());
        return settings != null && settings.isDisableSslVerification();
    }

    // --- REQUEST SETS CRUD ---

    @GetMapping("/sets")
    public List<MReqSet> getSets() {
        return storageService.readList(MODULE_NAME, SETS_FILE, MReqSet.class);
    }

    @PostMapping("/sets")
    public MReqSet saveSet(@RequestBody MReqSet set) {
        List<MReqSet> sets = getSets();
        String now = Instant.now().toString();
        set.setUpdatedAt(now);

        if (set.getId() == null || set.getId().isBlank()) {
            set.setId(UUID.randomUUID().toString());
            set.setCreatedAt(now);
            sets.add(set);
        } else {
            sets = sets.stream()
                    .map(s -> s.getId().equals(set.getId()) ? set : s)
                    .collect(java.util.stream.Collectors.toList());
        }

        storageService.writeList(MODULE_NAME, SETS_FILE, sets);
        return set;
    }

    @DeleteMapping("/sets/{id}")
    public void deleteSet(@PathVariable String id) {
        List<MReqSet> sets = getSets().stream()
                .filter(s -> !s.getId().equals(id))
                .collect(java.util.stream.Collectors.toList());
        storageService.writeList(MODULE_NAME, SETS_FILE, sets);
    }

    // --- OAUTH PROFILES CRUD & TOKEN FETCHER ---

    @GetMapping("/oauth")
    public List<OAuthProfile> getOAuthProfiles() {
        return storageService.readList(MODULE_NAME, OAUTH_FILE, OAuthProfile.class);
    }

    @PostMapping("/oauth")
    public OAuthProfile saveOAuthProfile(@RequestBody OAuthProfile profile) {
        List<OAuthProfile> profiles = getOAuthProfiles();
        profile.setUpdatedAt(Instant.now().toString());

        if (profile.getId() == null || profile.getId().isBlank()) {
            profile.setId(UUID.randomUUID().toString());
            profiles.add(profile);
        } else {
            profiles = profiles.stream()
                    .map(p -> p.getId().equals(profile.getId()) ? profile : p)
                    .collect(java.util.stream.Collectors.toList());
        }

        storageService.writeList(MODULE_NAME, OAUTH_FILE, profiles);
        return profile;
    }

    @DeleteMapping("/oauth/{id}")
    public void deleteOAuthProfile(@PathVariable String id) {
        List<OAuthProfile> profiles = getOAuthProfiles().stream()
                .filter(p -> !p.getId().equals(id))
                .collect(java.util.stream.Collectors.toList());
        storageService.writeList(MODULE_NAME, OAUTH_FILE, profiles);
    }

    @PostMapping("/oauth/{id}/token")
    public ResponseEntity<OAuthProfile> refreshToken(@PathVariable String id) {
        List<OAuthProfile> profiles = getOAuthProfiles();
        OAuthProfile profile = profiles.stream()
                .filter(p -> p.getId().equals(id))
                .findFirst()
                .orElse(null);

        if (profile == null) {
            return ResponseEntity.notFound().build();
        }

        try {
            if ("bearer".equalsIgnoreCase(profile.getGrantType()) || "apikey".equalsIgnoreCase(profile.getGrantType())) {
                // Static bearer or API key token
                return ResponseEntity.ok(profile);
            }

            // Client Credentials or Password Grant HTTP Request
            if (profile.getTokenUrl() != null && !profile.getTokenUrl().isBlank()) {
                String body = "grant_type=" + profile.getGrantType()
                        + "&client_id=" + (profile.getClientId() != null ? profile.getClientId() : "")
                        + "&client_secret=" + (profile.getClientSecret() != null ? profile.getClientSecret() : "");

                if ("password".equalsIgnoreCase(profile.getGrantType())) {
                    body += "&username=" + (profile.getUsername() != null ? profile.getUsername() : "")
                            + "&password=" + (profile.getPassword() != null ? profile.getPassword() : "");
                }

                HttpRequest tokenReq = HttpRequest.newBuilder()
                        .uri(URI.create(profile.getTokenUrl()))
                        .header("Content-Type", "application/x-www-form-urlencoded")
                        .POST(HttpRequest.BodyPublishers.ofString(body))
                        .build();

                HttpClient oauthClient = isGlobalSslDisabled() ? SslUtils.createHttpClient(true) : defaultHttpClient;
                HttpResponse<String> resp = oauthClient.send(tokenReq, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                    // Simple token extraction from JSON response ("access_token":"...")
                    java.util.regex.Matcher m = java.util.regex.Pattern.compile("\"access_token\"\\s*:\\s*\"([^\"]+)\"").matcher(resp.body());
                    if (m.find()) {
                        profile.setCurrentToken(m.group(1));
                        profile.setExpiresAt(System.currentTimeMillis() + 3600000);
                        saveOAuthProfile(profile);
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("OAuth Token fetch failed: " + e.getMessage());
        }

        return ResponseEntity.ok(profile);
    }

    // --- CSV TEMPLATES CRUD ---

    @GetMapping("/csv-templates")
    public List<CsvTemplate> getCsvTemplates() {
        return storageService.readList(MODULE_NAME, CSV_TEMPLATES_FILE, CsvTemplate.class);
    }

    @PostMapping("/csv-templates")
    public CsvTemplate saveCsvTemplate(@RequestBody CsvTemplate tpl) {
        List<CsvTemplate> list = getCsvTemplates();
        tpl.setUpdatedAt(Instant.now().toString());

        if (tpl.getId() == null || tpl.getId().isBlank()) {
            tpl.setId(UUID.randomUUID().toString());
            list.add(tpl);
        } else {
            list = list.stream()
                    .map(t -> t.getId().equals(tpl.getId()) ? tpl : t)
                    .collect(java.util.stream.Collectors.toList());
        }

        storageService.writeList(MODULE_NAME, CSV_TEMPLATES_FILE, list);
        return tpl;
    }

    @DeleteMapping("/csv-templates/{id}")
    public void deleteCsvTemplate(@PathVariable String id) {
        List<CsvTemplate> list = getCsvTemplates().stream()
                .filter(t -> !t.getId().equals(id))
                .collect(java.util.stream.Collectors.toList());
        storageService.writeList(MODULE_NAME, CSV_TEMPLATES_FILE, list);
    }

    // --- WORKSPACE IMPORT & EXPORT ---

    public static class WorkspaceExport {
        public List<MReqSet> sets = new ArrayList<>();
        public List<OAuthProfile> oauthProfiles = new ArrayList<>();
        public List<CsvTemplate> csvTemplates = new ArrayList<>();
        public String exportedAt = Instant.now().toString();
    }

    @GetMapping("/export")
    public ResponseEntity<WorkspaceExport> exportWorkspace() {
        WorkspaceExport exp = new WorkspaceExport();
        exp.sets = getSets();
        exp.oauthProfiles = getOAuthProfiles();
        exp.csvTemplates = getCsvTemplates();
        return ResponseEntity.ok(exp);
    }

    @PostMapping("/import")
    public ResponseEntity<Map<String, Object>> importWorkspace(@RequestBody WorkspaceExport imp) {
        int setsImported = 0;
        int oauthImported = 0;
        int csvImported = 0;

        if (imp.sets != null && !imp.sets.isEmpty()) {
            List<MReqSet> existing = getSets();
            for (MReqSet s : imp.sets) {
                if (s.getId() == null) s.setId(UUID.randomUUID().toString());
                existing.add(s);
                setsImported++;
            }
            storageService.writeList(MODULE_NAME, SETS_FILE, existing);
        }

        if (imp.oauthProfiles != null && !imp.oauthProfiles.isEmpty()) {
            List<OAuthProfile> existing = getOAuthProfiles();
            for (OAuthProfile o : imp.oauthProfiles) {
                if (o.getId() == null) o.setId(UUID.randomUUID().toString());
                existing.add(o);
                oauthImported++;
            }
            storageService.writeList(MODULE_NAME, OAUTH_FILE, existing);
        }

        if (imp.csvTemplates != null && !imp.csvTemplates.isEmpty()) {
            List<CsvTemplate> existing = getCsvTemplates();
            for (CsvTemplate c : imp.csvTemplates) {
                if (c.getId() == null) c.setId(UUID.randomUUID().toString());
                existing.add(c);
                csvImported++;
            }
            storageService.writeList(MODULE_NAME, CSV_TEMPLATES_FILE, existing);
        }

        Map<String, Object> res = new HashMap<>();
        res.put("setsImported", setsImported);
        res.put("oauthImported", oauthImported);
        res.put("csvImported", csvImported);
        return ResponseEntity.ok(res);
    }

    // --- CSV PARSER API ---

    public static class ParseCsvRequest {
        public String csvText;
    }

    public static class ParseCsvResponse {
        public List<String> headers = new ArrayList<>();
        public List<Map<String, String>> rows = new ArrayList<>();
    }

    @PostMapping("/parse-csv")
    public ResponseEntity<ParseCsvResponse> parseCsv(@RequestBody ParseCsvRequest req) {
        ParseCsvResponse res = new ParseCsvResponse();
        if (req.csvText == null || req.csvText.isBlank()) {
            return ResponseEntity.ok(res);
        }

        String[] lines = req.csvText.split("\\r?\\n");
        if (lines.length == 0) return ResponseEntity.ok(res);

        String[] headers = lines[0].split(",");
        for (String h : headers) {
            res.headers.add(h.trim());
        }

        for (int i = 1; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.isEmpty()) continue;
            String[] cols = line.split(",");
            Map<String, String> rowMap = new LinkedHashMap<>();
            for (int c = 0; c < res.headers.size(); c++) {
                String val = c < cols.length ? cols[c].trim() : "";
                rowMap.put(res.headers.get(c), val);
            }
            res.rows.add(rowMap);
        }

        return ResponseEntity.ok(res);
    }

    // --- BATCH & PARALLEL EXECUTION ENGINE ---

    @PostMapping("/sets/{id}/execute")
    public ResponseEntity<MReqRunResult> executeSet(@PathVariable String id) {
        List<MReqSet> sets = getSets();
        MReqSet set = sets.stream()
                .filter(s -> s.getId().equals(id))
                .findFirst()
                .orElse(null);

        if (set == null) {
            return ResponseEntity.notFound().build();
        }

        long runStartTime = System.currentTimeMillis();

        // 1. Fetch OAuth Token if set references an OAuth Profile
        OAuthProfile activeOAuth = null;
        if (set.getOauthProfileId() != null && !set.getOauthProfileId().isBlank()) {
            activeOAuth = getOAuthProfiles().stream()
                    .filter(p -> p.getId().equals(set.getOauthProfileId()))
                    .findFirst()
                    .orElse(null);
        }

        // 2. Parse CSV rows if available
        List<Map<String, String>> dataRows = new ArrayList<>();
        if (set.getCsvText() != null && !set.getCsvText().isBlank()) {
            ParseCsvRequest csvReq = new ParseCsvRequest();
            csvReq.csvText = set.getCsvText();
            ParseCsvResponse parsed = parseCsv(csvReq).getBody();
            if (parsed != null && !parsed.rows.isEmpty()) {
                dataRows = parsed.rows;
            }
        }

        if (dataRows.isEmpty()) {
            dataRows.add(new HashMap<>());
        }

        int concurrency = Math.max(1, Math.min(50, set.getConcurrency() != null ? set.getConcurrency() : 5));
        ExecutorService executor = Executors.newFixedThreadPool(concurrency);

        List<CompletableFuture<List<MReqRunResult.IterationLog>>> futures = new ArrayList<>();
        Map<String, String> runtimeExtractedVars = new ConcurrentHashMap<>();

        if (set.getEnvironmentVars() != null) {
            runtimeExtractedVars.putAll(set.getEnvironmentVars());
        }

        final OAuthProfile finalOAuth = activeOAuth;
        int iterationCount = dataRows.size();

        for (int iterIdx = 0; iterIdx < iterationCount; iterIdx++) {
            final int currentIterIndex = iterIdx;
            final Map<String, String> rowMap = dataRows.get(iterIdx);

            CompletableFuture<List<MReqRunResult.IterationLog>> future = CompletableFuture.supplyAsync(() -> {
                List<MReqRunResult.IterationLog> logs = new ArrayList<>();

                Map<String, String> combinedVars = new HashMap<>(runtimeExtractedVars);
                combinedVars.putAll(rowMap);

                for (MReqItem reqItem : set.getRequests()) {
                    MReqRunResult.IterationLog log = new MReqRunResult.IterationLog();
                    log.iterationIndex = currentIterIndex + 1;
                    log.requestId = reqItem.getId();
                    log.requestName = reqItem.getName();
                    log.method = reqItem.getMethod();

                    String targetUrl = interpolateVariables(reqItem.getUrl(), combinedVars);
                    String targetBody = interpolateVariables(reqItem.getBody(), combinedVars);
                    log.url = targetUrl;

                    long start = System.currentTimeMillis();
                    try {
                        HttpRequest.Builder reqBuilder = HttpRequest.newBuilder()
                                .uri(URI.create(targetUrl))
                                .timeout(Duration.ofSeconds(30));

                        // Determine effective OAuth Profile (Item override > Suite default)
                        OAuthProfile effectiveOAuth = finalOAuth;
                        if (reqItem.getOauthProfileId() != null && !reqItem.getOauthProfileId().isBlank()) {
                            effectiveOAuth = getOAuthProfiles().stream()
                                    .filter(p -> p.getId().equals(reqItem.getOauthProfileId()))
                                    .findFirst()
                                    .orElse(finalOAuth);
                        }

                        // Auto-inject OAuth Header if effective profile active
                        if (effectiveOAuth != null && effectiveOAuth.getCurrentToken() != null && !effectiveOAuth.getCurrentToken().isBlank()) {
                            String headerName = (effectiveOAuth.getTokenHeaderName() != null && !effectiveOAuth.getTokenHeaderName().isBlank())
                                    ? effectiveOAuth.getTokenHeaderName() : "Authorization";
                            String prefix = effectiveOAuth.getTokenPrefix() != null ? effectiveOAuth.getTokenPrefix() : "Bearer ";
                            reqBuilder.header(headerName, prefix + effectiveOAuth.getCurrentToken());
                        }

                        // Explicit Headers
                        if (reqItem.getHeaders() != null) {
                            reqItem.getHeaders().forEach((k, v) -> {
                                if (k != null && !k.isBlank()) {
                                    String subV = interpolateVariables(v, combinedVars);
                                    try { reqBuilder.header(k.trim(), subV); } catch (Exception ignored) {}
                                }
                            });
                        }

                        HttpRequest.BodyPublisher bodyPub = (targetBody != null && !targetBody.isBlank())
                                ? HttpRequest.BodyPublishers.ofString(targetBody)
                                : HttpRequest.BodyPublishers.noBody();

                        String m = reqItem.getMethod() != null ? reqItem.getMethod().toUpperCase() : "GET";
                        if ("POST".equals(m) || "PUT".equals(m) || "PATCH".equals(m)) {
                            reqBuilder.method(m, bodyPub);
                        } else if ("DELETE".equals(m)) {
                            reqBuilder.method("DELETE", bodyPub);
                        } else {
                            reqBuilder.GET();
                        }

                        boolean disableSsl = Boolean.TRUE.equals(reqItem.getIgnoreSslErrors()) || isGlobalSslDisabled();
                        HttpClient client = disableSsl ? SslUtils.createHttpClient(true) : defaultHttpClient;

                        HttpResponse<String> resp = client.send(reqBuilder.build(), HttpResponse.BodyHandlers.ofString());
                        long latency = System.currentTimeMillis() - start;

                        log.statusCode = resp.statusCode();
                        log.latencyMs = latency;
                        log.responseBody = resp.body();

                        boolean statusOk = reqItem.getExpectedStatus() == null || reqItem.getExpectedStatus() == resp.statusCode();
                        boolean latencyOk = reqItem.getMaxLatencyMs() == null || latency <= reqItem.getMaxLatencyMs();

                        log.passed = statusOk && latencyOk;
                        if (!statusOk) {
                            log.failureReason = "Expected HTTP " + reqItem.getExpectedStatus() + " but got " + resp.statusCode();
                        } else if (!latencyOk) {
                            log.failureReason = "Response time (" + latency + "ms) exceeded max (" + reqItem.getMaxLatencyMs() + "ms)";
                        }

                        if (reqItem.getExtractVarName() != null && !reqItem.getExtractVarName().isBlank()) {
                            String extractedVal = resp.body();
                            if (reqItem.getExtractRegex() != null && !reqItem.getExtractRegex().isBlank()) {
                                java.util.regex.Matcher matcher = java.util.regex.Pattern.compile(reqItem.getExtractRegex()).matcher(resp.body());
                                if (matcher.find()) {
                                    extractedVal = matcher.groupCount() >= 1 ? matcher.group(1) : matcher.group(0);
                                }
                            }
                            runtimeExtractedVars.put(reqItem.getExtractVarName().trim(), extractedVal);
                        }

                    } catch (Exception e) {
                        log.statusCode = 500;
                        log.latencyMs = System.currentTimeMillis() - start;
                        log.passed = false;
                        if (SslUtils.isSslException(e)) {
                            log.isSslError = true;
                            log.sslFailureDetails = SslUtils.formatSslErrorMessage(e, targetUrl);
                            log.failureReason = "SSL Certificate Verification Failed: " + (e.getMessage() != null ? e.getMessage() : "Untrusted certificate");
                        } else {
                            log.failureReason = "Execution failed: " + e.getMessage();
                        }
                    }

                    logs.add(log);
                }

                return logs;
            }, executor);

            futures.add(future);
        }

        CompletableFuture.allOf(futures.toArray(new CompletableFuture[0])).join();
        executor.shutdown();

        MReqRunResult result = new MReqRunResult();
        result.setRunId(UUID.randomUUID().toString());
        result.setSetId(set.getId());
        result.setSetName(set.getName());
        result.setTimestamp(Instant.now().toString());
        result.setDurationMs(System.currentTimeMillis() - runStartTime);

        List<MReqRunResult.IterationLog> allLogs = new ArrayList<>();
        int totalPassed = 0;
        int totalFailed = 0;
        long totalLatency = 0;

        for (CompletableFuture<List<MReqRunResult.IterationLog>> f : futures) {
            try {
                List<MReqRunResult.IterationLog> iterLogs = f.get();
                for (MReqRunResult.IterationLog l : iterLogs) {
                    allLogs.add(l);
                    if (l.passed) totalPassed++;
                    else totalFailed++;
                    totalLatency += l.latencyMs;
                }
            } catch (Exception ignored) {}
        }

        result.setTotalRequests(allLogs.size());
        result.setPassedCount(totalPassed);
        result.setFailedCount(totalFailed);
        result.setAvgLatencyMs(allLogs.isEmpty() ? 0 : (double) totalLatency / allLogs.size());
        result.setLogs(allLogs);

        List<MReqRunResult> history = getHistory();
        history.add(0, result);
        if (history.size() > 50) history = history.subList(0, 50);
        storageService.writeList(MODULE_NAME, HISTORY_FILE, history);

        return ResponseEntity.ok(result);
    }

    private String interpolateVariables(String template, Map<String, String> variables) {
        if (template == null || variables == null || variables.isEmpty()) return template;
        String result = template;
        for (Map.Entry<String, String> entry : variables.entrySet()) {
            if (entry.getKey() != null && entry.getValue() != null) {
                result = result.replace("${" + entry.getKey() + "}", entry.getValue());
            }
        }
        return result;
    }

    // --- RUN HISTORY ---

    @GetMapping("/history")
    public List<MReqRunResult> getHistory() {
        return storageService.readList(MODULE_NAME, HISTORY_FILE, MReqRunResult.class);
    }

    @DeleteMapping("/history")
    public void clearHistory() {
        storageService.writeList(MODULE_NAME, HISTORY_FILE, new ArrayList<>());
    }
}
