package com.axon.service;

import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

@Service
public class KubeService {

    private static final int DEFAULT_TIMEOUT_SECONDS = 60;
    private static final Set<String> ALLOWED_BINARIES = Set.of("kubectl", "kconnect");
    private static final Set<String> DESTRUCTIVE_VERBS = Set.of(
        "delete", "drain", "cordon", "uncordon", "taint"
    );

    /**
     * Result object returned from command execution.
     */
    public static class ExecResult {
        public final int exitCode;
        public final String stdout;
        public final String stderr;
        public final long durationMs;
        public final boolean timedOut;
        public final boolean isDestructive;

        public ExecResult(int exitCode, String stdout, String stderr, long durationMs, boolean timedOut, boolean isDestructive) {
            this.exitCode = exitCode;
            this.stdout = stdout;
            this.stderr = stderr;
            this.durationMs = durationMs;
            this.timedOut = timedOut;
            this.isDestructive = isDestructive;
        }
    }

    /**
     * Validates and sanitizes a command string.
     * Only kubectl and kconnect commands are permitted.
     */
    public boolean isCommandAllowed(String command) {
        if (command == null || command.isBlank()) return false;
        String trimmed = command.trim();
        for (String bin : ALLOWED_BINARIES) {
            if (trimmed.startsWith(bin + " ") || trimmed.equals(bin)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Checks if a command is destructive (needs extra confirmation in UI).
     */
    public boolean isDestructiveCommand(String command) {
        if (command == null) return false;
        String lower = command.toLowerCase();
        for (String verb : DESTRUCTIVE_VERBS) {
            if (lower.contains(" " + verb + " ") || lower.contains(" " + verb)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Build the kconnect login command matching exact user pattern:
     * kconnect use eks --region=REGION --username=USER --password=PASS --role-arn=EKS_ROLE --alias=ALIAS
     */
    public String buildKconnectCommand(String provider, String username, String password,
                                       String role, String region, String alias) {
        StringBuilder sb = new StringBuilder("kconnect use " + (provider != null && !provider.isBlank() ? provider : "eks"));
        if (region != null && !region.isBlank()) {
            sb.append(" --region=").append(region);
        }
        if (username != null && !username.isBlank()) {
            sb.append(" --username=").append(username);
        }
        if (password != null && !password.isBlank()) {
            sb.append(" --password=").append(password);
        }
        if (role != null && !role.isBlank()) {
            sb.append(" --role-arn=").append(role);
        }
        if (alias != null && !alias.isBlank()) {
            sb.append(" --alias=").append(alias);
        }
        return sb.toString();
    }

    /**
     * Returns the kconnect command with password masked for UI display.
     */
    public String buildKconnectCommandMasked(String provider, String username,
                                              String role, String region, String alias) {
        StringBuilder sb = new StringBuilder("kconnect use " + (provider != null && !provider.isBlank() ? provider : "eks"));
        if (region != null && !region.isBlank()) {
            sb.append(" --region=").append(region);
        }
        if (username != null && !username.isBlank()) {
            sb.append(" --username=").append(username);
        }
        sb.append(" --password=****");
        if (role != null && !role.isBlank()) {
            sb.append(" --role-arn=").append(role);
        }
        if (alias != null && !alias.isBlank()) {
            sb.append(" --alias=").append(alias);
        }
        return sb.toString();
    }

    /**
     * Build command for setting default namespace on current context.
     * kubectl config set-context --current --namespace=NAMESPACE
     */
    public String buildSetNamespaceCommand(String namespace) {
        return "kubectl config set-context --current --namespace=" + namespace;
    }

    /**
     * Execute a shell command synchronously and return the combined result.
     * The command string is split by spaces respecting quoted arguments.
     */
    public ExecResult execute(String commandString, int timeoutSeconds) {
        long startTime = Instant.now().toEpochMilli();
        boolean isDestructive = isDestructiveCommand(commandString);

        List<String> parts = tokenizeCommand(commandString);
        if (parts.isEmpty()) {
            return new ExecResult(-1, "", "Empty command", 0, false, isDestructive);
        }

        ProcessBuilder pb = new ProcessBuilder(parts);
        pb.redirectErrorStream(true);

        StringBuilder output = new StringBuilder();
        int exitCode = -1;
        boolean timedOut = false;

        try {
            Process process = pb.start();
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    output.append(line).append("\n");
                }
            }

            timedOut = !process.waitFor(timeoutSeconds, TimeUnit.SECONDS);
            if (timedOut) {
                process.destroyForcibly();
                exitCode = -2;
            } else {
                exitCode = process.exitValue();
            }
        } catch (Exception e) {
            output.append("\nError: ").append(e.getMessage());
        }

        long duration = Instant.now().toEpochMilli() - startTime;
        String out = output.toString();
        String err = exitCode != 0 ? out : "";
        String stdout = exitCode == 0 ? out : "";

        return new ExecResult(exitCode, stdout, err, duration, timedOut, isDestructive);
    }

    /**
     * Overload with default timeout.
     */
    public ExecResult execute(String commandString) {
        return execute(commandString, DEFAULT_TIMEOUT_SECONDS);
    }

    /**
     * Execute a kubectl command and stream output line by line via consumer callback.
     * Used for SSE endpoint for commands like "kubectl logs -f".
     */
    public void executeStreaming(String commandString, Consumer<String> lineConsumer, Runnable onComplete) {
        if (!isCommandAllowed(commandString)) {
            lineConsumer.accept("ERROR: Command not allowed. Only kubectl and kconnect are permitted.");
            onComplete.run();
            return;
        }

        List<String> parts = tokenizeCommand(commandString);
        if (parts.isEmpty()) {
            lineConsumer.accept("ERROR: Empty command.");
            onComplete.run();
            return;
        }

        ProcessBuilder pb = new ProcessBuilder(parts);
        pb.redirectErrorStream(true);

        Thread streamThread = new Thread(() -> {
            try {
                Process process = pb.start();
                try (BufferedReader reader = new BufferedReader(
                        new InputStreamReader(process.getInputStream()))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        lineConsumer.accept(line);
                    }
                }
                process.waitFor(DEFAULT_TIMEOUT_SECONDS, TimeUnit.SECONDS);
            } catch (Exception e) {
                lineConsumer.accept("ERROR: " + e.getMessage());
            } finally {
                onComplete.run();
            }
        });
        streamThread.setDaemon(true);
        streamThread.start();
    }

    /**
     * Get all kubectl contexts from kubeconfig.
     */
    public ExecResult getContexts() {
        return execute("kubectl config get-contexts --no-headers -o name");
    }

    /**
     * Get current active context.
     */
    public ExecResult getCurrentContext() {
        return execute("kubectl config current-context");
    }

    /**
     * Switch to a named kubeconfig context.
     */
    public ExecResult switchContext(String contextName) {
        return execute("kubectl config use-context " + contextName);
    }

    /**
     * Get all namespaces in the current cluster.
     */
    public ExecResult getNamespaces() {
        return execute("kubectl get namespaces --no-headers -o name");
    }

    /**
     * Tokenize a command string into a list of arguments,
     * respecting single and double-quoted arguments.
     */
    private List<String> tokenizeCommand(String command) {
        List<String> parts = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        char inQuote = 0;

        for (char c : command.toCharArray()) {
            if ((c == '"' || c == '\'') && inQuote == 0) {
                inQuote = c;
            } else if (c == inQuote) {
                inQuote = 0;
            } else if (c == ' ' && inQuote == 0) {
                if (current.length() > 0) {
                    parts.add(current.toString());
                    current.setLength(0);
                }
            } else {
                current.append(c);
            }
        }

        if (current.length() > 0) {
            parts.add(current.toString());
        }

        return parts;
    }
}
