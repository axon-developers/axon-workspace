package com.axon.controller;

import com.axon.model.KubeProfile;
import com.axon.model.KubeSavedCommand;
import com.axon.service.KubeService;
import com.axon.service.StorageService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/kube")
@CrossOrigin(origins = "*")
public class KubeController {

    private static final String MODULE_NAME = "kubemate";
    private static final String PROFILES_FILE = "profiles.json";
    private static final String COMMANDS_FILE = "commands.json";

    private final KubeService kubeService;
    private final StorageService storageService;
    private final com.axon.service.KubeSafetyService kubeSafetyService;

    public KubeController(KubeService kubeService, StorageService storageService, com.axon.service.KubeSafetyService kubeSafetyService) {
        this.kubeService = kubeService;
        this.storageService = storageService;
        this.kubeSafetyService = kubeSafetyService;
    }

    // ─── Profile Management ────────────────────────────────────────────────────

    @GetMapping("/profiles")
    public List<KubeProfile> getProfiles() {
        List<KubeProfile> profiles = storageService.readList(MODULE_NAME, PROFILES_FILE, KubeProfile.class);
        // Never send passwords back to frontend
        profiles.forEach(p -> p.setPassword(null));
        return profiles;
    }

    @PostMapping("/profiles")
    public KubeProfile saveProfile(@RequestBody KubeProfile profile) {
        List<KubeProfile> profiles = storageService.readList(MODULE_NAME, PROFILES_FILE, KubeProfile.class);

        if (profile.getId() == null || profile.getId().isEmpty()) {
            profile.setId(UUID.randomUUID().toString());
            profile.setLoginStatus("disconnected");
            profiles.add(profile);
        } else {
            // Preserve stored password if incoming password is null/blank
            profiles = profiles.stream().map(p -> {
                if (p.getId().equals(profile.getId())) {
                    if (profile.getPassword() == null || profile.getPassword().isBlank()) {
                        profile.setPassword(p.getPassword());
                    }
                    return profile;
                }
                return p;
            }).collect(Collectors.toList());
        }

        storageService.writeList(MODULE_NAME, PROFILES_FILE, profiles);

        // Return without password
        KubeProfile safe = profile;
        safe.setPassword(null);
        return safe;
    }

    @DeleteMapping("/profiles/{id}")
    public Map<String, String> deleteProfile(@PathVariable String id) {
        List<KubeProfile> profiles = storageService.readList(MODULE_NAME, PROFILES_FILE, KubeProfile.class);
        profiles = profiles.stream()
                .filter(p -> !p.getId().equals(id))
                .collect(Collectors.toList());
        storageService.writeList(MODULE_NAME, PROFILES_FILE, profiles);
        return Map.of("status", "deleted");
    }

    // ─── kconnect Login & Context Setup ────────────────────────────────────────

    @PostMapping("/connect")
    public Map<String, Object> connectProfile(@RequestBody Map<String, String> body) {
        String profileId = body.get("profileId");
        List<KubeProfile> profiles = storageService.readList(MODULE_NAME, PROFILES_FILE, KubeProfile.class);

        KubeProfile profile = profiles.stream()
                .filter(p -> p.getId().equals(profileId))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Profile not found: " + profileId));

        // Step 1: Run kconnect command
        String kconnectCmd = kubeService.buildKconnectCommand(
                profile.getProvider(), profile.getUsername(), profile.getPassword(),
                profile.getRole(), profile.getRegion(), profile.getAlias());

        KubeService.ExecResult result1 = kubeService.execute(kconnectCmd);
        StringBuilder fullOutput = new StringBuilder();
        fullOutput.append("$ ").append(kubeService.buildKconnectCommandMasked(
                profile.getProvider(), profile.getUsername(), profile.getRole(), profile.getRegion(), profile.getAlias())).append("\n");
        fullOutput.append(result1.stdout).append(result1.stderr);

        int finalExitCode = result1.exitCode;

        // Step 2: If kconnect succeeded and namespace is provided, set default namespace on current context
        if (result1.exitCode == 0) {
            profile.setLoginStatus("connected");
            profile.setLastConnected(Instant.now().toString());
            profile.setLoginError(null);

            if (profile.getNamespace() != null && !profile.getNamespace().isBlank()) {
                String setNsCmd = kubeService.buildSetNamespaceCommand(profile.getNamespace());
                fullOutput.append("\n$ ").append(setNsCmd).append("\n");
                KubeService.ExecResult result2 = kubeService.execute(setNsCmd);
                fullOutput.append(result2.stdout).append(result2.stderr);
            }

            // Step 3: Fetch current active context name
            KubeService.ExecResult currentCtx = kubeService.getCurrentContext();
            if (currentCtx.exitCode == 0 && !currentCtx.stdout.isBlank()) {
                profile.setContextName(currentCtx.stdout.trim());
            } else if (profile.getAlias() != null && !profile.getAlias().isBlank()) {
                profile.setContextName(profile.getAlias());
            }
        } else {
            profile.setLoginStatus("error");
            profile.setLoginError(result1.stdout + result1.stderr);
        }

        storageService.writeList(MODULE_NAME, PROFILES_FILE, profiles);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("exitCode", finalExitCode);
        response.put("output", fullOutput.toString());
        response.put("durationMs", result1.durationMs);
        response.put("loginStatus", profile.getLoginStatus());
        response.put("contextName", profile.getContextName());
        response.put("error", profile.getLoginError());
        return response;
    }

    @GetMapping("/connect/preview")
    public Map<String, String> previewConnectCommand(@RequestParam String profileId) {
        List<KubeProfile> profiles = storageService.readList(MODULE_NAME, PROFILES_FILE, KubeProfile.class);
        KubeProfile profile = profiles.stream()
                .filter(p -> p.getId().equals(profileId))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Profile not found: " + profileId));

        String maskedKconnect = kubeService.buildKconnectCommandMasked(
                profile.getProvider(), profile.getUsername(),
                profile.getRole(), profile.getRegion(), profile.getAlias());

        String setNsCmd = kubeService.buildSetNamespaceCommand(
                profile.getNamespace() != null && !profile.getNamespace().isBlank() ? profile.getNamespace() : "default");

        String fullPreview = maskedKconnect + "\n" + setNsCmd;

        return Map.of("command", fullPreview);
    }

    // ─── Contexts & Namespaces ─────────────────────────────────────────────────

    @GetMapping("/contexts")
    public Map<String, Object> getContexts() {
        KubeService.ExecResult allContexts = kubeService.getContexts();
        KubeService.ExecResult currentCtx = kubeService.getCurrentContext();

        List<String> contexts = Arrays.stream(allContexts.stdout.split("\n"))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .collect(Collectors.toList());

        return Map.of(
                "contexts", contexts,
                "current", currentCtx.stdout.trim(),
                "exitCode", allContexts.exitCode
        );
    }

    @PostMapping("/context/switch")
    public Map<String, Object> switchContext(@RequestBody Map<String, String> body) {
        String contextName = body.get("context");
        KubeService.ExecResult result = kubeService.switchContext(contextName);
        return Map.of(
                "exitCode", result.exitCode,
                "output", result.stdout + result.stderr,
                "context", contextName
        );
    }

    @GetMapping("/namespaces")
    public Map<String, Object> getNamespaces() {
        KubeService.ExecResult result = kubeService.getNamespaces();
        List<String> namespaces = Arrays.stream(result.stdout.split("\n"))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .map(s -> s.replace("namespace/", ""))
                .collect(Collectors.toList());

        return Map.of(
                "namespaces", namespaces,
                "exitCode", result.exitCode
        );
    }

    // ─── Command Execution & Safety Interceptor ───────────────────────────────

    @GetMapping("/explain")
    public com.axon.service.KubeSafetyService.CommandExplanationDto explainCommand(@RequestParam String command) {
        return kubeSafetyService.explainCommand(command);
    }

    @PostMapping("/exec")
    public Map<String, Object> execCommand(@RequestBody Map<String, Object> body) {
        String command = (String) body.get("command");
        String profileId = (String) body.get("profileId");
        boolean confirmed = Boolean.TRUE.equals(body.get("confirmed"));
        int timeout = body.containsKey("timeoutSeconds")
                ? (int) body.get("timeoutSeconds")
                : 60;

        if (!kubeService.isCommandAllowed(command)) {
            return Map.of(
                    "exitCode", -1,
                    "output", "Command not allowed. Only kubectl and kconnect commands are permitted.",
                    "stdout", "",
                    "stderr", "Forbidden command",
                    "durationMs", 0,
                    "isDestructive", false,
                    "allowed", false
            );
        }

        // Fetch execution mode of profile (default READ_ONLY)
        String executionMode = "READ_ONLY";
        if (profileId != null && !profileId.isBlank()) {
            KubeProfile profile = storageService.readList(MODULE_NAME, PROFILES_FILE, KubeProfile.class).stream()
                    .filter(p -> profileId.equals(p.getId()))
                    .findFirst().orElse(null);
            if (profile != null) {
                executionMode = profile.getExecutionMode();
            }
        }

        // Validate execution mode permissions
        try {
            kubeSafetyService.validateExecutionPermission(executionMode, command, confirmed);
        } catch (SecurityException se) {
            return Map.of(
                    "exitCode", -403,
                    "output", se.getMessage(),
                    "stdout", "",
                    "stderr", se.getMessage(),
                    "durationMs", 0,
                    "isDestructive", true,
                    "allowed", false,
                    "blockedBySafety", true
            );
        }

        KubeService.ExecResult result = kubeService.execute(command, timeout);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("exitCode", result.exitCode);
        response.put("stdout", result.stdout);
        response.put("stderr", result.stderr);
        response.put("output", result.stdout + result.stderr);
        response.put("durationMs", result.durationMs);
        response.put("timedOut", result.timedOut);
        response.put("isDestructive", result.isDestructive);
        response.put("allowed", true);
        return response;
    }

    @PostMapping("/preview")
    public Map<String, Object> previewCommand(@RequestBody Map<String, String> body) {
        String command = (String) body.get("command");
        boolean allowed = kubeService.isCommandAllowed(command);
        boolean destructive = kubeService.isDestructiveCommand(command);
        return Map.of(
                "command", command != null ? command.trim() : "",
                "allowed", allowed,
                "isDestructive", destructive,
                "warning", destructive ? "This is a destructive operation. Verify carefully before executing." : ""
        );
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamCommand(@RequestParam String command) {
        SseEmitter emitter = new SseEmitter(120_000L); // 2 min timeout

        if (!kubeService.isCommandAllowed(command)) {
            try {
                emitter.send(SseEmitter.event().data("ERROR: Command not allowed."));
                emitter.complete();
            } catch (IOException e) {
                emitter.completeWithError(e);
            }
            return emitter;
        }

        kubeService.executeStreaming(
                command,
                line -> {
                    try {
                        emitter.send(SseEmitter.event().data(line));
                    } catch (IOException e) {
                        emitter.completeWithError(e);
                    }
                },
                emitter::complete
        );

        return emitter;
    }

    // ─── Runbook Commands ──────────────────────────────────────────────────────

    @GetMapping("/commands")
    public List<KubeSavedCommand> getSavedCommands() {
        return storageService.readList(MODULE_NAME, COMMANDS_FILE, KubeSavedCommand.class);
    }

    @PostMapping("/commands")
    public KubeSavedCommand saveCommand(@RequestBody KubeSavedCommand command) {
        List<KubeSavedCommand> commands = storageService.readList(MODULE_NAME, COMMANDS_FILE, KubeSavedCommand.class);
        if (command.getId() == null || command.getId().isEmpty()) {
            command.setId(UUID.randomUUID().toString());
            commands.add(command);
        } else {
            commands = commands.stream()
                    .map(c -> c.getId().equals(command.getId()) ? command : c)
                    .collect(Collectors.toList());
        }
        storageService.writeList(MODULE_NAME, COMMANDS_FILE, commands);
        return command;
    }

    @DeleteMapping("/commands/{id}")
    public Map<String, String> deleteCommand(@PathVariable String id) {
        List<KubeSavedCommand> commands = storageService.readList(MODULE_NAME, COMMANDS_FILE, KubeSavedCommand.class);
        commands = commands.stream()
                .filter(c -> !c.getId().equals(id))
                .collect(Collectors.toList());
        storageService.writeList(MODULE_NAME, COMMANDS_FILE, commands);
        return Map.of("status", "deleted");
    }

    // ─── POD METRICS (FEATURE 14) ─────────────────────────────────────────────

    @GetMapping("/metrics/{profileId}")
    public List<Map<String, Object>> getPodMetrics(@PathVariable String profileId, @RequestParam(defaultValue = "default") String namespace) {
        List<Map<String, Object>> metrics = new ArrayList<>();
        try {
            KubeProfile profile = storageService.readList(MODULE_NAME, PROFILES_FILE, KubeProfile.class).stream()
                    .filter(p -> profileId.equals(p.getId()))
                    .findFirst().orElse(null);

            if (profile != null) {
                KubeService.ExecResult result = kubeService.execute("kubectl top pods -n " + namespace + " --no-headers", 10);
                String output = result.stdout;
                if (output != null && !output.isBlank()) {
                    for (String line : output.split("\n")) {
                        String[] parts = line.trim().split("\\s+");
                        if (parts.length >= 3) {
                            Map<String, Object> item = new HashMap<>();
                            item.put("podName", parts[0]);
                            item.put("cpu", parts[1]); // e.g. "15m"
                            item.put("memory", parts[2]); // e.g. "128Mi"
                            metrics.add(item);
                        }
                    }
                }
            }
        } catch (Exception e) {
            // Metrics server might not be installed, return empty list gracefully
        }
        return metrics;
    }
}
