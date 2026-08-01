package com.axon.controller;

import com.axon.model.*;
import com.axon.service.JenxSequenceRunner;
import com.axon.service.JenxService;
import com.axon.service.StorageService;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/**
 * JenxController — REST API for the JenX Jenkins Job Manager module.
 *
 * Manages:
 *  - Jenkins auth configs (CRUD + test)
 *  - Job definitions (CRUD + quick trigger)
 *  - Sequence definitions (CRUD)
 *  - Sequence execution (start, cancel, status, SSE stream)
 *  - Run history
 */
@RestController
@RequestMapping("/api/jenx")
@CrossOrigin(origins = "*")
public class JenxController {

    private static final String MODULE = "jenx";
    private static final String FILE_CONFIGS   = "configs.json";
    private static final String FILE_APPS      = "apps.json";
    private static final String FILE_JOBS      = "jobs.json";
    private static final String FILE_SEQUENCES = "sequences.json";
    private static final String FILE_HISTORY   = "history.json";

    @Autowired private StorageService storage;
    @Autowired private JenxService jenxService;
    @Autowired private JenxSequenceRunner sequenceRunner;

    @PostConstruct
    public void init() {
        // Wire completion callback to persist runs to history
        sequenceRunner.setCompletionCallback(result -> {
            List<JenxRunResult> history = storage.readList(MODULE, FILE_HISTORY, JenxRunResult.class);
            history.add(0, result); // newest first
            if (history.size() > 100) history = history.subList(0, 100); // keep last 100
            storage.writeList(MODULE, FILE_HISTORY, history);
        });
    }

    // ─── AUTH CONFIGS ──────────────────────────────────────────────────────────────

    @GetMapping("/configs")
    public ResponseEntity<List<JenxConfig>> getConfigs() {
        List<JenxConfig> configs = storage.readList(MODULE, FILE_CONFIGS, JenxConfig.class);
        // Mask API tokens before sending to frontend
        configs.forEach(c -> c.setApiToken("****"));
        return ResponseEntity.ok(configs);
    }

    @PostMapping("/configs")
    public ResponseEntity<JenxConfig> createConfig(@RequestBody JenxConfig config) {
        List<JenxConfig> configs = storage.readList(MODULE, FILE_CONFIGS, JenxConfig.class);
        config.setId(UUID.randomUUID().toString());
        config.setCreatedAt(Instant.now().toString());
        config.setConnectionStatus("untested");
        configs.add(config);
        storage.writeList(MODULE, FILE_CONFIGS, configs);

        JenxConfig masked = cloneConfigMasked(config);
        return ResponseEntity.ok(masked);
    }

    @PutMapping("/configs/{id}")
    public ResponseEntity<JenxConfig> updateConfig(@PathVariable String id,
                                                    @RequestBody JenxConfig updated) {
        List<JenxConfig> configs = storage.readList(MODULE, FILE_CONFIGS, JenxConfig.class);
        for (int i = 0; i < configs.size(); i++) {
            if (id.equals(configs.get(i).getId())) {
                updated.setId(id);
                // Preserve existing token if client sends "****"
                if ("****".equals(updated.getApiToken())) {
                    updated.setApiToken(configs.get(i).getApiToken());
                }
                configs.set(i, updated);
                storage.writeList(MODULE, FILE_CONFIGS, configs);
                return ResponseEntity.ok(cloneConfigMasked(updated));
            }
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/configs/{id}")
    public ResponseEntity<Void> deleteConfig(@PathVariable String id) {
        List<JenxConfig> configs = storage.readList(MODULE, FILE_CONFIGS, JenxConfig.class);
        configs.removeIf(c -> id.equals(c.getId()));
        storage.writeList(MODULE, FILE_CONFIGS, configs);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/configs/{id}/test")
    public ResponseEntity<Map<String, Object>> testConfig(@PathVariable String id) {
        JenxConfig config = findConfigById(id);
        if (config == null) return ResponseEntity.notFound().build();

        JenxService.JenkinsTestResult result = jenxService.testConnection(config);

        // Update stored status
        List<JenxConfig> configs = storage.readList(MODULE, FILE_CONFIGS, JenxConfig.class);
        configs.stream().filter(c -> id.equals(c.getId())).findFirst().ifPresent(c -> {
            c.setConnectionStatus(result.ok ? "ok" : "error");
            c.setConnectionMessage(result.message);
            c.setJenkinsVersion(result.version);
            c.setLastTestedAt(Instant.now().toString());
        });
        storage.writeList(MODULE, FILE_CONFIGS, configs);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("ok", result.ok);
        response.put("message", result.message);
        response.put("version", result.version);
        response.put("durationMs", result.durationMs);
        return ResponseEntity.ok(response);
    }

    // ─── APPS ──────────────────────────────────────────────────────────────────────

    @GetMapping("/apps")
    public ResponseEntity<List<JenxApp>> getApps() {
        return ResponseEntity.ok(storage.readList(MODULE, FILE_APPS, JenxApp.class));
    }

    @PostMapping("/apps")
    public ResponseEntity<JenxApp> createApp(@RequestBody JenxApp app) {
        List<JenxApp> apps = storage.readList(MODULE, FILE_APPS, JenxApp.class);
        app.setId(UUID.randomUUID().toString());
        app.setCreatedAt(Instant.now().toString());
        app.setUpdatedAt(Instant.now().toString());
        if (app.getJobIds() == null) app.setJobIds(new ArrayList<>());
        apps.add(app);
        storage.writeList(MODULE, FILE_APPS, apps);
        return ResponseEntity.ok(app);
    }

    @PutMapping("/apps/{id}")
    public ResponseEntity<JenxApp> updateApp(@PathVariable String id, @RequestBody JenxApp updated) {
        List<JenxApp> apps = storage.readList(MODULE, FILE_APPS, JenxApp.class);
        for (int i = 0; i < apps.size(); i++) {
            if (id.equals(apps.get(i).getId())) {
                updated.setId(id);
                updated.setUpdatedAt(Instant.now().toString());
                if (updated.getJobIds() == null) updated.setJobIds(new ArrayList<>());
                apps.set(i, updated);
                storage.writeList(MODULE, FILE_APPS, apps);
                return ResponseEntity.ok(updated);
            }
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/apps/{id}")
    public ResponseEntity<Void> deleteApp(@PathVariable String id) {
        List<JenxApp> apps = storage.readList(MODULE, FILE_APPS, JenxApp.class);
        apps.removeIf(a -> id.equals(a.getId()));
        storage.writeList(MODULE, FILE_APPS, apps);

        // Also detach jobs from this app
        List<JenxJob> jobs = storage.readList(MODULE, FILE_JOBS, JenxJob.class);
        boolean modified = false;
        for (JenxJob job : jobs) {
            if (id.equals(job.getAppId())) {
                job.setAppId(null);
                modified = true;
            }
        }
        if (modified) {
            storage.writeList(MODULE, FILE_JOBS, jobs);
        }

        return ResponseEntity.ok().build();
    }

    // ─── JOBS ──────────────────────────────────────────────────────────────────────

    @GetMapping("/jobs")
    public ResponseEntity<List<JenxJob>> getJobs() {
        return ResponseEntity.ok(storage.readList(MODULE, FILE_JOBS, JenxJob.class));
    }

    @PostMapping("/jobs")
    public ResponseEntity<JenxJob> createJob(@RequestBody JenxJob job) {
        List<JenxJob> jobs = storage.readList(MODULE, FILE_JOBS, JenxJob.class);
        job.setId(UUID.randomUUID().toString());
        job.setCreatedAt(Instant.now().toString());
        job.setUpdatedAt(Instant.now().toString());
        jobs.add(job);
        storage.writeList(MODULE, FILE_JOBS, jobs);
        return ResponseEntity.ok(job);
    }

    @PutMapping("/jobs/{id}")
    public ResponseEntity<JenxJob> updateJob(@PathVariable String id, @RequestBody JenxJob updated) {
        List<JenxJob> jobs = storage.readList(MODULE, FILE_JOBS, JenxJob.class);
        for (int i = 0; i < jobs.size(); i++) {
            if (id.equals(jobs.get(i).getId())) {
                updated.setId(id);
                updated.setUpdatedAt(Instant.now().toString());
                jobs.set(i, updated);
                storage.writeList(MODULE, FILE_JOBS, jobs);
                return ResponseEntity.ok(updated);
            }
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/jobs/{id}")
    public ResponseEntity<Void> deleteJob(@PathVariable String id) {
        List<JenxJob> jobs = storage.readList(MODULE, FILE_JOBS, JenxJob.class);
        jobs.removeIf(j -> id.equals(j.getId()));
        storage.writeList(MODULE, FILE_JOBS, jobs);
        return ResponseEntity.ok().build();
    }

    /**
     * Quick-trigger a single job (not in a sequence).
     * Body: { params: { KEY: "value", ... } }
     */
    @PostMapping("/jobs/{id}/trigger")
    public ResponseEntity<Map<String, Object>> triggerJob(@PathVariable String id,
                                                           @RequestBody(required = false) Map<String, Object> body) {
        JenxJob job = findJobById(id);
        if (job == null) return ResponseEntity.notFound().build();

        JenxConfig config = findConfigById(job.getConfigId());
        if (config == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Jenkins config not found for this job"));
        }

        @SuppressWarnings("unchecked")
        Map<String, String> params = body != null && body.containsKey("params")
                ? (Map<String, String>) body.get("params")
                : new LinkedHashMap<>();

        // Build request preview
        String preview = jenxService.buildTriggerPreview(job, params, config.getUsername());

        JenxService.JenkinsTriggerResult result = jenxService.triggerJob(job, params, config);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("ok", result.ok);
        response.put("message", result.message);
        response.put("queueItemId", result.queueItemId);
        response.put("buildNumber", result.buildNumber);
        response.put("preview", preview);
        return ResponseEntity.ok(response);
    }

    /**
     * Preview a job trigger (builds HTTP request string) without executing.
     */
    @PostMapping("/jobs/{id}/preview")
    public ResponseEntity<Map<String, Object>> previewJobTrigger(@PathVariable String id,
                                                                   @RequestBody(required = false) Map<String, Object> body) {
        JenxJob job = findJobById(id);
        if (job == null) return ResponseEntity.notFound().build();

        JenxConfig config = findConfigById(job.getConfigId());
        String username = config != null ? config.getUsername() : "user";

        @SuppressWarnings("unchecked")
        Map<String, String> params = body != null && body.containsKey("params")
                ? (Map<String, String>) body.get("params")
                : new LinkedHashMap<>();

        String preview = jenxService.buildTriggerPreview(job, params, username);
        return ResponseEntity.ok(Map.of("preview", preview));
    }

    // ─── SEQUENCES ────────────────────────────────────────────────────────────────

    @GetMapping("/sequences")
    public ResponseEntity<List<JenxSequence>> getSequences() {
        return ResponseEntity.ok(storage.readList(MODULE, FILE_SEQUENCES, JenxSequence.class));
    }

    @PostMapping("/sequences")
    public ResponseEntity<JenxSequence> createSequence(@RequestBody JenxSequence sequence) {
        List<JenxSequence> sequences = storage.readList(MODULE, FILE_SEQUENCES, JenxSequence.class);
        sequence.setId(UUID.randomUUID().toString());
        sequence.setCreatedAt(Instant.now().toString());
        sequence.setUpdatedAt(Instant.now().toString());
        sequence.setLastRunStatus("idle");
        // Assign IDs to steps if missing
        if (sequence.getSteps() != null) {
            for (JenxSequenceStep step : sequence.getSteps()) {
                if (step.getId() == null || step.getId().isBlank()) {
                    step.setId(UUID.randomUUID().toString());
                }
            }
        }
        sequences.add(sequence);
        storage.writeList(MODULE, FILE_SEQUENCES, sequences);
        return ResponseEntity.ok(sequence);
    }

    @PutMapping("/sequences/{id}")
    public ResponseEntity<JenxSequence> updateSequence(@PathVariable String id,
                                                        @RequestBody JenxSequence updated) {
        List<JenxSequence> sequences = storage.readList(MODULE, FILE_SEQUENCES, JenxSequence.class);
        for (int i = 0; i < sequences.size(); i++) {
            if (id.equals(sequences.get(i).getId())) {
                updated.setId(id);
                updated.setUpdatedAt(Instant.now().toString());
                if (updated.getSteps() != null) {
                    for (JenxSequenceStep step : updated.getSteps()) {
                        if (step.getId() == null || step.getId().isBlank()) {
                            step.setId(UUID.randomUUID().toString());
                        }
                    }
                }
                sequences.set(i, updated);
                storage.writeList(MODULE, FILE_SEQUENCES, sequences);
                return ResponseEntity.ok(updated);
            }
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/sequences/{id}")
    public ResponseEntity<Void> deleteSequence(@PathVariable String id) {
        List<JenxSequence> sequences = storage.readList(MODULE, FILE_SEQUENCES, JenxSequence.class);
        sequences.removeIf(s -> id.equals(s.getId()));
        storage.writeList(MODULE, FILE_SEQUENCES, sequences);
        return ResponseEntity.ok().build();
    }

    // ─── SEQUENCE EXECUTION ───────────────────────────────────────────────────────

    /**
     * Start executing a sequence. Returns the initial run result immediately.
     */
    @PostMapping("/sequences/{id}/run")
    public ResponseEntity<JenxRunResult> runSequence(@PathVariable String id) {
        JenxSequence sequence = findSequenceById(id);
        if (sequence == null) return ResponseEntity.notFound().build();

        List<JenxJob> jobs = storage.readList(MODULE, FILE_JOBS, JenxJob.class);

        // Resolve configs for each job
        List<JenxConfig> allConfigs = storage.readList(MODULE, FILE_CONFIGS, JenxConfig.class);

        // Use first available config or job's specific config
        JenxConfig config = null;
        if (!allConfigs.isEmpty()) {
            config = allConfigs.get(0); // default: first config
            if (sequence.getSteps() != null && !sequence.getSteps().isEmpty()) {
                String firstJobId = sequence.getSteps().get(0).getJobId();
                JenxJob firstJob = jobs.stream()
                        .filter(j -> firstJobId.equals(j.getId())).findFirst().orElse(null);
                if (firstJob != null && firstJob.getConfigId() != null) {
                    JenxConfig jobConfig = allConfigs.stream()
                            .filter(c -> firstJob.getConfigId().equals(c.getId())).findFirst().orElse(null);
                    if (jobConfig != null) config = jobConfig;
                }
            }
        }

        if (config == null) {
            return ResponseEntity.badRequest().build();
        }

        // Update sequence last run info
        List<JenxSequence> sequences = storage.readList(MODULE, FILE_SEQUENCES, JenxSequence.class);
        for (JenxSequence s : sequences) {
            if (id.equals(s.getId())) {
                s.setLastRunAt(Instant.now().toString());
                s.setLastRunStatus("running");
                break;
            }
        }
        storage.writeList(MODULE, FILE_SEQUENCES, sequences);

        JenxRunResult run = sequenceRunner.startSequence(sequence, jobs, config);

        // Update sequence with runId
        sequences = storage.readList(MODULE, FILE_SEQUENCES, JenxSequence.class);
        for (JenxSequence s : sequences) {
            if (id.equals(s.getId())) {
                s.setLastRunId(run.getSequenceRunId());
                break;
            }
        }
        storage.writeList(MODULE, FILE_SEQUENCES, sequences);

        return ResponseEntity.ok(run);
    }

    /**
     * Get current status of an active run.
     */
    @GetMapping("/runs/{runId}")
    public ResponseEntity<Object> getRunStatus(@PathVariable String runId) {
        JenxRunResult active = sequenceRunner.getRunState(runId);
        if (active != null) return ResponseEntity.ok(active);

        // Check history
        List<JenxRunResult> history = storage.readList(MODULE, FILE_HISTORY, JenxRunResult.class);
        return history.stream()
                .filter(r -> runId.equals(r.getSequenceRunId()))
                .findFirst()
                .<ResponseEntity<Object>>map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * SSE stream for live updates on a run.
     */
    @GetMapping(value = "/runs/{runId}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamRun(@PathVariable String runId) {
        return sequenceRunner.subscribeToRun(runId);
    }

    /**
     * Cancel an active run.
     */
    @DeleteMapping("/runs/{runId}")
    public ResponseEntity<Map<String, Object>> cancelRun(@PathVariable String runId) {
        boolean cancelled = sequenceRunner.cancelRun(runId);
        if (cancelled) {
            return ResponseEntity.ok(Map.of("ok", true, "message", "Run cancelled"));
        }
        return ResponseEntity.ok(Map.of("ok", false, "message", "Run not found or already completed"));
    }

    /**
     * Get all active runs.
     */
    @GetMapping("/runs/active")
    public ResponseEntity<Collection<JenxRunResult>> getActiveRuns() {
        return ResponseEntity.ok(sequenceRunner.getActiveRuns());
    }

    // ─── HISTORY ──────────────────────────────────────────────────────────────────

    @GetMapping("/runs")
    public ResponseEntity<List<JenxRunResult>> getHistory() {
        return ResponseEntity.ok(storage.readList(MODULE, FILE_HISTORY, JenxRunResult.class));
    }

    @GetMapping("/runs/summary")
    public ResponseEntity<Map<String, Object>> getHistorySummary() {
        List<JenxRunResult> history = storage.readList(MODULE, FILE_HISTORY, JenxRunResult.class);
        long total = history.size();
        long success = history.stream().filter(r -> "success".equalsIgnoreCase(r.getStatus())).count();
        long failed = history.stream().filter(r -> "failed".equalsIgnoreCase(r.getStatus())).count();
        double successRate = total > 0 ? (success * 100.0 / total) : 0.0;

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalRuns", total);
        summary.put("successRuns", success);
        summary.put("failedRuns", failed);
        summary.put("successRate", Math.round(successRate * 10.0) / 10.0);
        return ResponseEntity.ok(summary);
    }

    @DeleteMapping("/runs/history")
    public ResponseEntity<Void> clearHistory() {
        storage.writeList(MODULE, FILE_HISTORY, new ArrayList<>());
        return ResponseEntity.ok().build();
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────────

    private JenxConfig findConfigById(String id) {
        if (id == null) return null;
        return storage.readList(MODULE, FILE_CONFIGS, JenxConfig.class)
                .stream().filter(c -> id.equals(c.getId())).findFirst().orElse(null);
    }

    private JenxJob findJobById(String id) {
        if (id == null) return null;
        return storage.readList(MODULE, FILE_JOBS, JenxJob.class)
                .stream().filter(j -> id.equals(j.getId())).findFirst().orElse(null);
    }

    private JenxSequence findSequenceById(String id) {
        if (id == null) return null;
        return storage.readList(MODULE, FILE_SEQUENCES, JenxSequence.class)
                .stream().filter(s -> id.equals(s.getId())).findFirst().orElse(null);
    }

    private JenxConfig cloneConfigMasked(JenxConfig original) {
        JenxConfig masked = new JenxConfig();
        masked.setId(original.getId());
        masked.setDisplayName(original.getDisplayName());
        masked.setJenkinsUrl(original.getJenkinsUrl());
        masked.setUsername(original.getUsername());
        masked.setApiToken("****");
        masked.setCreatedAt(original.getCreatedAt());
        masked.setLastTestedAt(original.getLastTestedAt());
        masked.setConnectionStatus(original.getConnectionStatus());
        masked.setConnectionMessage(original.getConnectionMessage());
        masked.setJenkinsVersion(original.getJenkinsVersion());
        return masked;
    }
}
