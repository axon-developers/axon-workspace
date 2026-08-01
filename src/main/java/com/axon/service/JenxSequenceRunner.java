package com.axon.service;

import com.axon.model.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.logging.Logger;

/**
 * JenxSequenceRunner — Multi-threaded sequence execution engine.
 *
 * Responsibilities:
 *  - Manages a thread pool for running sequences concurrently.
 *  - Executes steps sequentially within a sequence (with abort-on-failure).
 *  - Resolves variable interpolation between steps.
 *  - Broadcasts SSE events to subscribed frontend clients.
 *  - Persists completed run results via callback (controller handles persistence).
 */
@Service
public class JenxSequenceRunner {

    private static final Logger log = Logger.getLogger(JenxSequenceRunner.class.getName());

    @Autowired
    private JenxService jenxService;

    // Thread pool: supports up to 4 concurrent sequence runs
    private final ExecutorService threadPool = Executors.newFixedThreadPool(4, r -> {
        Thread t = new Thread(r, "jenx-runner-" + System.nanoTime());
        t.setDaemon(true);
        return t;
    });

    // In-memory run state (keyed by sequenceRunId)
    private final ConcurrentHashMap<String, JenxRunResult> activeRuns = new ConcurrentHashMap<>();

    // SSE emitters per run (keyed by sequenceRunId)
    private final ConcurrentHashMap<String, List<SseEmitter>> runEmitters = new ConcurrentHashMap<>();

    // Callback to notify when a run is complete (for persistence)
    private RunCompletionCallback completionCallback;

    public interface RunCompletionCallback {
        void onRunComplete(JenxRunResult result);
    }

    public void setCompletionCallback(RunCompletionCallback cb) {
        this.completionCallback = cb;
    }

    // ─── Public API ───────────────────────────────────────────────────────────────

    /**
     * Start executing a sequence asynchronously. Returns the run result (with status=running).
     */
    public JenxRunResult startSequence(JenxSequence sequence, List<JenxJob> jobs,
                                        JenxConfig config) {
        String runId = UUID.randomUUID().toString();

        // Build initial run result
        JenxRunResult run = new JenxRunResult();
        run.setSequenceRunId(runId);
        run.setSequenceId(sequence.getId());
        run.setSequenceName(sequence.getName());
        run.setStatus("running");
        run.setStartedAt(Instant.now().toString());
        run.setTotalSteps(sequence.getSteps() != null ? sequence.getSteps().size() : 0);
        run.setCompletedSteps(0);
        run.setFailedSteps(0);

        // Initialize step results
        List<JenxStepResult> stepResults = new ArrayList<>();
        if (sequence.getSteps() != null) {
            for (JenxSequenceStep step : sequence.getSteps()) {
                JenxJob job = findJob(step.getJobId(), jobs);
                JenxStepResult sr = new JenxStepResult();
                sr.setStepId(step.getId());
                sr.setJobId(step.getJobId());
                sr.setJobName(job != null ? job.getName() : "Unknown Job");
                sr.setJobType(job != null ? job.getType() : "build");
                sr.setStatus("pending");
                sr.setCapturedVars(new LinkedHashMap<>());
                stepResults.add(sr);
            }
        }
        run.setStepResults(stepResults);

        activeRuns.put(runId, run);
        runEmitters.put(runId, new CopyOnWriteArrayList<>());

        // Submit to thread pool
        threadPool.submit(() -> executeSequence(run, sequence, jobs, config));

        return run;
    }

    /**
     * Cancel an active run.
     */
    public boolean cancelRun(String runId) {
        JenxRunResult run = activeRuns.get(runId);
        if (run != null && "running".equals(run.getStatus())) {
            run.setStatus("cancelled");
            run.setCompletedAt(Instant.now().toString());
            broadcastUpdate(runId, run);
            activeRuns.remove(runId);
            closeEmitters(runId);
            return true;
        }
        return false;
    }

    /**
     * Get current state of an active run.
     */
    public JenxRunResult getRunState(String runId) {
        return activeRuns.get(runId);
    }

    /**
     * Get all active runs.
     */
    public Collection<JenxRunResult> getActiveRuns() {
        return activeRuns.values();
    }

    /**
     * Register an SSE emitter for live updates on a run.
     */
    public SseEmitter subscribeToRun(String runId) {
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);
        List<SseEmitter> emitters = runEmitters.computeIfAbsent(runId, k -> new CopyOnWriteArrayList<>());
        emitters.add(emitter);

        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> emitters.remove(emitter));
        emitter.onError(e -> emitters.remove(emitter));

        // Send current state immediately on subscribe
        JenxRunResult current = activeRuns.get(runId);
        if (current != null) {
            try {
                emitter.send(SseEmitter.event().name("update").data(current));
            } catch (Exception ignored) {}
        }

        return emitter;
    }

    // ─── Core Execution Logic ─────────────────────────────────────────────────────

    private void executeSequence(JenxRunResult run, JenxSequence sequence,
                                  List<JenxJob> jobs, JenxConfig config) {
        List<JenxSequenceStep> steps = sequence.getSteps();
        if (steps == null || steps.isEmpty()) {
            finalizeRun(run, "success");
            return;
        }

        // Sort steps by order
        steps.sort(Comparator.comparingInt(JenxSequenceStep::getOrder));

        // Captured vars map: alias → {varName → value}
        Map<String, Map<String, String>> capturedVars = new LinkedHashMap<>();

        long runStart = System.currentTimeMillis();

        for (int i = 0; i < steps.size(); i++) {
            // Check if cancelled
            if ("cancelled".equals(run.getStatus())) {
                abortRemainingSteps(run, i);
                return;
            }

            JenxSequenceStep step = steps.get(i);
            JenxJob job = findJob(step.getJobId(), jobs);
            JenxStepResult stepResult = run.getStepResults().get(i);

            if (job == null) {
                stepResult.setStatus("failed");
                stepResult.setErrorMessage("Job not found: " + step.getJobId());
                run.setFailedSteps(run.getFailedSteps() + 1);
                broadcastUpdate(run.getSequenceRunId(), run);
                if (sequence.isAbortOnFailure()) {
                    abortRemainingSteps(run, i + 1);
                    finalizeRun(run, "failed");
                    return;
                }
                continue;
            }

            // Mark step as running
            stepResult.setStatus("running");
            stepResult.setStartedAt(Instant.now().toString());
            broadcastUpdate(run.getSequenceRunId(), run);

            boolean stepOk = executeStep(step, job, stepResult, capturedVars, config);

            if (stepOk) {
                run.setCompletedSteps(run.getCompletedSteps() + 1);
                // Store captured variables for subsequent steps
                if (step.getAlias() != null && !step.getAlias().isBlank()
                        && stepResult.getCapturedVars() != null) {
                    capturedVars.put(step.getAlias(), stepResult.getCapturedVars());
                }
            } else {
                run.setFailedSteps(run.getFailedSteps() + 1);
                broadcastUpdate(run.getSequenceRunId(), run);
                if (sequence.isAbortOnFailure()) {
                    abortRemainingSteps(run, i + 1);
                    run.setTotalDurationMs(System.currentTimeMillis() - runStart);
                    finalizeRun(run, "failed");
                    return;
                }
            }

            broadcastUpdate(run.getSequenceRunId(), run);
        }

        run.setTotalDurationMs(System.currentTimeMillis() - runStart);
        String finalStatus = run.getFailedSteps() > 0 ? "failed" : "success";
        finalizeRun(run, finalStatus);
    }

    private boolean executeStep(JenxSequenceStep step, JenxJob job, JenxStepResult stepResult,
                                 Map<String, Map<String, String>> capturedVars, JenxConfig config) {
        long stepStart = System.currentTimeMillis();
        try {
            // 1. Resolve params with interpolation
            Map<String, String> resolvedParams = jenxService.resolveParams(step, job, capturedVars);

            // Store snapshot of resolved params
            StringBuilder paramSnapshot = new StringBuilder("{");
            resolvedParams.forEach((k, v) -> paramSnapshot.append("\"").append(k).append("\":\"").append(v).append("\","));
            if (paramSnapshot.charAt(paramSnapshot.length() - 1) == ',')
                paramSnapshot.deleteCharAt(paramSnapshot.length() - 1);
            paramSnapshot.append("}");
            stepResult.setResolvedParams(paramSnapshot.toString());

            // 2. Trigger job
            JenxService.JenkinsTriggerResult trigger = jenxService.triggerJob(job, resolvedParams, config);
            if (!trigger.ok) {
                stepResult.setStatus("failed");
                stepResult.setErrorMessage("Trigger failed: " + trigger.message);
                stepResult.setCompletedAt(Instant.now().toString());
                stepResult.setDurationMs(System.currentTimeMillis() - stepStart);
                return false;
            }

            // 3. Resolve build number from queue
            int buildNumber = -1;
            if (trigger.queueItemId > 0) {
                buildNumber = jenxService.resolveBuildNumberFromQueue(trigger.queueItemId, config);
            }
            stepResult.setJenkinsBuildNumber(buildNumber);

            // Always store buildNumber in capturedVars for subsequent steps in sequence
            Map<String, String> captured = stepResult.getCapturedVars();
            if (captured == null) captured = new LinkedHashMap<>();
            if (buildNumber > 0) {
                captured.put("buildNumber", String.valueOf(buildNumber));
            }
            stepResult.setCapturedVars(captured);

            // 4. Poll until build completes
            if (buildNumber > 0) {
                JenxService.JenkinsBuildStatus buildStatus =
                        jenxService.waitForBuildCompletion(job, buildNumber, config);

                // 5. Fetch console output
                String console = jenxService.fetchConsoleOutput(job, buildNumber, config);
                stepResult.setConsoleOutput(console);

                // 6. Capture additional output variables from console if regex is configured
                if (step.getOutputCaptureVar() != null && step.getOutputCaptureRegex() != null) {
                    String rawValue = jenxService.captureFromConsole(console, step.getOutputCaptureRegex());
                    if (rawValue != null) {
                        String finalValue = jenxService.applyPrefixTemplate(
                                step.getOutputPrefixTemplate(), rawValue);
                        stepResult.getCapturedVars().put(step.getOutputCaptureVar(), finalValue);
                    }
                }

                boolean success = "SUCCESS".equals(buildStatus.result);
                stepResult.setStatus(success ? "success" : "failed");
                if (!success) {
                    stepResult.setErrorMessage("Jenkins build result: " + buildStatus.result);
                }
            } else {
                // Build number unresolvable — treat as success if trigger was OK (fire and forget)
                stepResult.setStatus("success");
            }

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            stepResult.setStatus("aborted");
            stepResult.setErrorMessage("Interrupted");
        } catch (Exception e) {
            stepResult.setStatus("failed");
            stepResult.setErrorMessage("Unexpected error: " + e.getMessage());
            log.warning("JenX step execution error: " + e.getMessage());
        }

        stepResult.setCompletedAt(Instant.now().toString());
        stepResult.setDurationMs(System.currentTimeMillis() - stepStart);

        return "success".equals(stepResult.getStatus());
    }

    private void abortRemainingSteps(JenxRunResult run, int fromIndex) {
        List<JenxStepResult> results = run.getStepResults();
        if (results == null) return;
        for (int i = fromIndex; i < results.size(); i++) {
            JenxStepResult sr = results.get(i);
            if ("pending".equals(sr.getStatus())) {
                sr.setStatus("aborted");
            }
        }
    }

    private void finalizeRun(JenxRunResult run, String status) {
        run.setStatus(status);
        run.setCompletedAt(Instant.now().toString());
        broadcastUpdate(run.getSequenceRunId(), run);
        activeRuns.remove(run.getSequenceRunId());
        closeEmitters(run.getSequenceRunId());

        if (completionCallback != null) {
            completionCallback.onRunComplete(run);
        }
    }

    // ─── SSE Broadcast ────────────────────────────────────────────────────────────

    private void broadcastUpdate(String runId, JenxRunResult run) {
        List<SseEmitter> emitters = runEmitters.get(runId);
        if (emitters == null || emitters.isEmpty()) return;

        List<SseEmitter> dead = new ArrayList<>();
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().name("update").data(run));
            } catch (Exception e) {
                dead.add(emitter);
            }
        }
        emitters.removeAll(dead);
    }

    private void closeEmitters(String runId) {
        List<SseEmitter> emitters = runEmitters.remove(runId);
        if (emitters != null) {
            for (SseEmitter e : emitters) {
                try { e.complete(); } catch (Exception ignored) {}
            }
        }
    }

    // ─── Utility ─────────────────────────────────────────────────────────────────

    private JenxJob findJob(String jobId, List<JenxJob> jobs) {
        if (jobs == null || jobId == null) return null;
        return jobs.stream().filter(j -> jobId.equals(j.getId())).findFirst().orElse(null);
    }
}
