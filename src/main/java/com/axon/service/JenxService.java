package com.axon.service;

import com.axon.model.*;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * JenxService — HTTP client for Jenkins REST API.
 *
 * Handles:
 *  - Connection testing
 *  - Job triggering (with & without parameters)
 *  - Build status polling (using Jenkins JSON API)
 *  - Console output fetching
 *  - Variable interpolation ({{stepAlias.varName}} template resolution)
 */
@Service
public class JenxService {

    private static final int CONNECT_TIMEOUT_MS = 10_000;
    private static final int READ_TIMEOUT_MS = 30_000;
    private static final int POLL_INTERVAL_MS = 3_000;
    private static final int MAX_POLL_ATTEMPTS = 200; // 200 × 3s = 10 minutes max
    private static final int MAX_CONSOLE_LINES = 300;

    // ─── Result wrapper ─────────────────────────────────────────────────────────

    public static class JenkinsTestResult {
        public boolean ok;
        public String message;
        public String version;
        public long durationMs;
    }

    public static class JenkinsTriggerResult {
        public boolean ok;
        public int queueItemId;
        public int buildNumber;
        public String message;
    }

    public static class JenkinsBuildStatus {
        public boolean building;
        public String result;   // "SUCCESS" | "FAILURE" | "ABORTED" | null (still building)
        public int number;
        public long durationMs;
        public String url;
    }

    // ─── Connection Test ─────────────────────────────────────────────────────────

    /**
     * Test Jenkins connectivity. Calls GET /api/json on the root URL.
     */
    public JenkinsTestResult testConnection(JenxConfig config) {
        JenkinsTestResult result = new JenkinsTestResult();
        long start = System.currentTimeMillis();
        try {
            String apiUrl = normalizeUrl(config.getJenkinsUrl()) + "/api/json";
            HttpURLConnection conn = openConnection(apiUrl, config);
            conn.setRequestMethod("GET");
            int code = conn.getResponseCode();

            if (code == 200 || code == 201) {
                String body = readBody(conn);
                // Parse Jenkins version from header
                String version = conn.getHeaderField("X-Jenkins");
                result.ok = true;
                result.version = version != null ? version : "Unknown";
                result.message = "Connected successfully";
            } else {
                result.ok = false;
                result.message = "HTTP " + code + " — check credentials";
            }
        } catch (Exception e) {
            result.ok = false;
            result.message = "Connection failed: " + e.getMessage();
        }
        result.durationMs = System.currentTimeMillis() - start;
        return result;
    }

    // ─── Job Triggering ──────────────────────────────────────────────────────────

    /**
     * Trigger a Jenkins job with resolved parameters.
     * Uses buildWithParameters if params are provided, otherwise plain build.
     *
     * @param job      The JenxJob to trigger
     * @param params   Fully resolved key→value param map (after interpolation)
     * @param config   Jenkins credentials config
     * @return result containing queue item URL and eventual build number
     */
    public JenkinsTriggerResult triggerJob(JenxJob job, Map<String, String> params, JenxConfig config) {
        JenkinsTriggerResult result = new JenkinsTriggerResult();
        try {
            String baseUrl = normalizeUrl(job.getJobUrl());
            String endpoint;

            // Build form body
            StringBuilder formBody = new StringBuilder();
            if (params != null && !params.isEmpty()) {
                endpoint = baseUrl + "/buildWithParameters";
                for (Map.Entry<String, String> entry : params.entrySet()) {
                    if (formBody.length() > 0) formBody.append("&");
                    formBody.append(URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8));
                    formBody.append("=");
                    formBody.append(URLEncoder.encode(entry.getValue(), StandardCharsets.UTF_8));
                }
            } else {
                endpoint = baseUrl + "/build";
            }

            HttpURLConnection conn = openConnection(endpoint, config);
            conn.setRequestMethod("POST");
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");

            if (formBody.length() > 0) {
                byte[] bodyBytes = formBody.toString().getBytes(StandardCharsets.UTF_8);
                conn.setRequestProperty("Content-Length", String.valueOf(bodyBytes.length));
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(bodyBytes);
                }
            }

            int code = conn.getResponseCode();
            if (code == 201) {
                // Location header has queue item URL
                String location = conn.getHeaderField("Location");
                result.ok = true;
                result.message = "Build queued. Location: " + location;
                // Extract queue item ID from URL
                if (location != null) {
                    String[] parts = location.split("/");
                    for (int i = parts.length - 1; i >= 0; i--) {
                        if (!parts[i].isEmpty()) {
                            try {
                                result.queueItemId = Integer.parseInt(parts[i]);
                            } catch (NumberFormatException ignored) {}
                            break;
                        }
                    }
                }
            } else {
                result.ok = false;
                result.message = "Jenkins returned HTTP " + code;
            }
        } catch (Exception e) {
            result.ok = false;
            result.message = "Trigger failed: " + e.getMessage();
        }
        return result;
    }

    /**
     * After triggering, resolve the actual build number from the queue item.
     * Polls /queue/item/{id}/api/json until the executable is available.
     */
    public int resolveBuildNumberFromQueue(int queueItemId, JenxConfig config) {
        try {
            String url = normalizeUrl(config.getJenkinsUrl())
                    + "/queue/item/" + queueItemId + "/api/json";
            for (int i = 0; i < 60; i++) { // max 60 × 3s = 3 minutes
                Thread.sleep(POLL_INTERVAL_MS);
                HttpURLConnection conn = openConnection(url, config);
                conn.setRequestMethod("GET");
                if (conn.getResponseCode() == 200) {
                    String body = readBody(conn);
                    // Look for "number" inside "executable"
                    int execIdx = body.indexOf("\"executable\"");
                    if (execIdx >= 0) {
                        int numIdx = body.indexOf("\"number\"", execIdx);
                        if (numIdx >= 0) {
                            int colon = body.indexOf(":", numIdx);
                            int comma = body.indexOf(",", colon);
                            int brace = body.indexOf("}", colon);
                            int end = Math.min(comma > 0 ? comma : Integer.MAX_VALUE,
                                               brace > 0 ? brace : Integer.MAX_VALUE);
                            if (end > colon) {
                                String numStr = body.substring(colon + 1, end).trim();
                                return Integer.parseInt(numStr);
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            // Interrupted or parse error — return -1
        }
        return -1;
    }

    // ─── Build Status Polling ────────────────────────────────────────────────────

    /**
     * Poll Jenkins until the build finishes or timeout is reached.
     * Returns the final build status.
     */
    public JenkinsBuildStatus waitForBuildCompletion(JenxJob job, int buildNumber, JenxConfig config)
            throws InterruptedException {
        String url = normalizeUrl(job.getJobUrl()) + "/" + buildNumber + "/api/json";
        for (int i = 0; i < MAX_POLL_ATTEMPTS; i++) {
            Thread.sleep(POLL_INTERVAL_MS);
            JenkinsBuildStatus status = fetchBuildStatus(url, config);
            if (status != null && !status.building) {
                return status;
            }
        }
        // Timeout
        JenkinsBuildStatus timeout = new JenkinsBuildStatus();
        timeout.building = false;
        timeout.result = "FAILURE";
        timeout.number = buildNumber;
        return timeout;
    }

    private JenkinsBuildStatus fetchBuildStatus(String apiUrl, JenxConfig config) {
        try {
            HttpURLConnection conn = openConnection(apiUrl, config);
            conn.setRequestMethod("GET");
            if (conn.getResponseCode() == 200) {
                String body = readBody(conn);
                JenkinsBuildStatus s = new JenkinsBuildStatus();
                s.building = body.contains("\"building\":true");
                // Parse result field
                int resultIdx = body.indexOf("\"result\":");
                if (resultIdx >= 0) {
                    int startQuote = body.indexOf("\"", resultIdx + 9);
                    int endQuote = body.indexOf("\"", startQuote + 1);
                    if (startQuote >= 0 && endQuote > startQuote) {
                        s.result = body.substring(startQuote + 1, endQuote);
                    }
                }
                // Parse number
                int numIdx = body.indexOf("\"number\":");
                if (numIdx >= 0) {
                    int colon = body.indexOf(":", numIdx);
                    int comma = body.indexOf(",", colon);
                    if (comma > colon) {
                        try {
                            s.number = Integer.parseInt(body.substring(colon + 1, comma).trim());
                        } catch (NumberFormatException ignored) {}
                    }
                }
                return s;
            }
        } catch (Exception ignored) {}
        return null;
    }

    // ─── Console Output ──────────────────────────────────────────────────────────

    /**
     * Fetch console text for a specific build. Returns last MAX_CONSOLE_LINES lines.
     */
    public String fetchConsoleOutput(JenxJob job, int buildNumber, JenxConfig config) {
        try {
            String url = normalizeUrl(job.getJobUrl()) + "/" + buildNumber + "/consoleText";
            HttpURLConnection conn = openConnection(url, config);
            conn.setRequestMethod("GET");
            if (conn.getResponseCode() == 200) {
                String full = readBody(conn);
                String[] lines = full.split("\n");
                int start = Math.max(0, lines.length - MAX_CONSOLE_LINES);
                StringBuilder sb = new StringBuilder();
                for (int i = start; i < lines.length; i++) {
                    sb.append(lines[i]).append("\n");
                }
                return sb.toString();
            }
        } catch (Exception e) {
            return "Could not fetch console: " + e.getMessage();
        }
        return "";
    }

    // ─── Variable Interpolation Engine ───────────────────────────────────────────

    /**
     * Resolve parameter values for a sequence step.
     * Replaces {{stepAlias.varName}} templates using captured vars from prior steps.
     *
     * @param step         The sequence step being executed
     * @param job          The job definition (for default params)
     * @param capturedVars Map of stepAlias → {varName → value} from prior step results
     * @return Fully resolved param map to pass to Jenkins
     */
    public Map<String, String> resolveParams(JenxSequenceStep step, JenxJob job,
                                              Map<String, Map<String, String>> capturedVars) {
        Map<String, String> resolved = new LinkedHashMap<>();

        // Start with job's default param values
        if (job.getParams() != null) {
            for (JenxParam param : job.getParams()) {
                resolved.put(param.getKey(), param.getDefaultValue() != null ? param.getDefaultValue() : "");
            }
        }

        // Apply step overrides (may contain {{alias.var}} templates)
        if (step.getParamOverrides() != null) {
            for (Map.Entry<String, String> override : step.getParamOverrides().entrySet()) {
                String resolvedValue = interpolate(override.getValue(), capturedVars);
                resolved.put(override.getKey(), resolvedValue);
            }
        }

        return resolved;
    }

    /**
     * Interpolate a value string, replacing {{alias.var}} and {{var}} occurrences.
     * Searches capturedVars (alias -> map of varName -> val) or latest captured var.
     */
    public String interpolate(String template, Map<String, Map<String, String>> capturedVars) {
        if (template == null || !template.contains("{{")) return template;

        // First resolve {{alias.varName}}
        Pattern patternWithAlias = Pattern.compile("\\{\\{([a-zA-Z0-9_]+)\\.([a-zA-Z0-9_]+)\\}\\}");
        Matcher matcher = patternWithAlias.matcher(template);
        StringBuffer sb = new StringBuffer();
        while (matcher.find()) {
            String alias = matcher.group(1);
            String varName = matcher.group(2);
            String replacement = "";
            if (capturedVars != null && capturedVars.containsKey(alias) && capturedVars.get(alias).containsKey(varName)) {
                replacement = capturedVars.get(alias).get(varName);
            }
            matcher.appendReplacement(sb, Matcher.quoteReplacement(replacement));
        }
        matcher.appendTail(sb);
        String intermediate = sb.toString();

        // Next resolve single {{varName}} (e.g. {{buildNumber}}) looking up across all captured step maps
        if (intermediate.contains("{{")) {
            Pattern patternSingle = Pattern.compile("\\{\\{([a-zA-Z0-9_]+)\\}\\}");
            Matcher mSingle = patternSingle.matcher(intermediate);
            StringBuffer sb2 = new StringBuffer();
            while (mSingle.find()) {
                String varName = mSingle.group(1);
                String replacement = "";
                if (capturedVars != null) {
                    for (Map<String, String> stepVars : capturedVars.values()) {
                        if (stepVars.containsKey(varName)) {
                            replacement = stepVars.get(varName);
                        }
                    }
                }
                mSingle.appendReplacement(sb2, Matcher.quoteReplacement(replacement));
            }
            mSingle.appendTail(sb2);
            return sb2.toString();
        }

        return intermediate;
    }

    /**
     * Apply prefix template to a captured raw value.
     * e.g. prefixTemplate="1.0.0.{{value}}", rawValue="47" → "1.0.0.47"
     */
    public String applyPrefixTemplate(String prefixTemplate, String rawValue) {
        if (prefixTemplate == null || prefixTemplate.isBlank()) return rawValue;
        return prefixTemplate.replace("{{value}}", rawValue);
    }

    /**
     * Extract a captured variable from console output using a regex.
     * Group 1 of the regex is used as the value.
     */
    public String captureFromConsole(String consoleText, String regex) {
        if (regex == null || regex.isBlank() || consoleText == null) return null;
        try {
            Pattern p = Pattern.compile(regex, Pattern.MULTILINE);
            Matcher m = p.matcher(consoleText);
            if (m.find() && m.groupCount() >= 1) {
                return m.group(1);
            }
        } catch (Exception ignored) {}
        return null;
    }

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private StorageService storageService;

    // ─── HTTP Helpers ────────────────────────────────────────────────────────────

    private HttpURLConnection openConnection(String urlStr, JenxConfig config) throws Exception {
        URL url = new URL(urlStr);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
        conn.setReadTimeout(READ_TIMEOUT_MS);

        boolean disableSsl = false;
        if (storageService != null) {
            Settings settings = storageService.readObject("settings", "settings.json", Settings.class, new Settings());
            if (settings != null && settings.isDisableSslVerification()) {
                disableSsl = true;
            }
        }
        com.axon.util.SslUtils.configureConnection(conn, disableSsl);

        // Basic Auth
        String credentials = config.getUsername() + ":" + config.getApiToken();
        String encoded = Base64.getEncoder().encodeToString(
                credentials.getBytes(StandardCharsets.UTF_8));
        conn.setRequestProperty("Authorization", "Basic " + encoded);
        conn.setRequestProperty("Accept", "application/json");

        // Jenkins CSRF crumb is NOT needed for API token auth
        return conn;
    }

    private String readBody(HttpURLConnection conn) throws Exception {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line).append("\n");
            }
        }
        return sb.toString();
    }

    /**
     * Normalize a Jenkins URL by stripping trailing slashes.
     */
    public String normalizeUrl(String url) {
        if (url == null) return "";
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    /**
     * Build a safe preview URL (no credentials) for display in the UI.
     */
    public String buildTriggerPreview(JenxJob job, Map<String, String> resolvedParams, String username) {
        StringBuilder sb = new StringBuilder();
        sb.append("POST ").append(normalizeUrl(job.getJobUrl()));
        boolean hasParams = resolvedParams != null && !resolvedParams.isEmpty();
        sb.append(hasParams ? "/buildWithParameters" : "/build");
        sb.append("\nAuth: Basic ").append(username).append(":****");
        if (hasParams) {
            sb.append("\nParams:");
            for (Map.Entry<String, String> e : resolvedParams.entrySet()) {
                sb.append("\n  ").append(e.getKey()).append(" = ").append(e.getValue());
            }
        }
        return sb.toString();
    }
}
