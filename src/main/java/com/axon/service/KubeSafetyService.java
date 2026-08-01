package com.axon.service;

import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class KubeSafetyService {

    private static final Set<String> WRITE_VERBS = Set.of(
            "delete", "apply", "create", "patch", "replace", "edit",
            "scale", "rollout", "drain", "cordon", "uncordon", "taint",
            "exec", "port-forward", "attach", "autoscale", "expose", "label", "annotate"
    );

    public static class CommandExplanationDto {
        private String command;
        private String actionCategory; // "READ" or "WRITE"
        private String riskLevel;      // "NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"
        private String actionVerb;
        private String targetResource;
        private String impactExplanation;
        private String safetyWarning;

        public CommandExplanationDto() {}

        public CommandExplanationDto(String command, String actionCategory, String riskLevel, String actionVerb, String targetResource, String impactExplanation, String safetyWarning) {
            this.command = command;
            this.actionCategory = actionCategory;
            this.riskLevel = riskLevel;
            this.actionVerb = actionVerb;
            this.targetResource = targetResource;
            this.impactExplanation = impactExplanation;
            this.safetyWarning = safetyWarning;
        }

        public String getCommand() { return command; }
        public String getActionCategory() { return actionCategory; }
        public String getRiskLevel() { return riskLevel; }
        public String getActionVerb() { return actionVerb; }
        public String getTargetResource() { return targetResource; }
        public String getImpactExplanation() { return impactExplanation; }
        public String getSafetyWarning() { return safetyWarning; }
    }

    public boolean isWriteCommand(String command) {
        if (command == null || command.isBlank()) return false;
        String lowerStr = command.trim().toLowerCase();
        for (String verb : WRITE_VERBS) {
            if (lowerStr.contains(" " + verb + " ") || lowerStr.startsWith("kubectl " + verb) || lowerStr.startsWith(verb + " ")) {
                return true;
            }
        }
        return false;
    }

    public CommandExplanationDto explainCommand(String commandString) {
        if (commandString == null || commandString.isBlank()) {
            return new CommandExplanationDto("", "READ", "NONE", "none", "unknown", "No command specified.", "None.");
        }

        String trimmed = commandString.trim();
        String lower = trimmed.toLowerCase();

        boolean isWrite = isWriteCommand(trimmed);
        String verb = extractVerb(lower);
        String resource = extractResource(trimmed);

        if (!isWrite) {
            return new CommandExplanationDto(
                    trimmed,
                    "READ",
                    "NONE",
                    verb,
                    resource,
                    "Safe read inspection operation. Fetches telemetry or metadata without modifying cluster state.",
                    "No cluster state modification will occur."
            );
        }

        // Generate tailored risk and impact explanations based on verb and resource
        String riskLevel = "HIGH";
        String impact = "";
        String warning = "";

        if (verb.equals("delete")) {
            riskLevel = resource.contains("node") || resource.contains("namespace") ? "CRITICAL" : "HIGH";
            impact = "Permanently deletes target resource (" + resource + ") from the Kubernetes cluster. If deleting a pod, Kubernetes will attempt to reschedule a replacement if part of a controller.";
            warning = "Potential for temporary service disruption or data loss if target is a PersistentVolume or unmanaged pod.";
        } else if (verb.equals("scale")) {
            riskLevel = "MEDIUM";
            impact = "Modifies the target replica count for " + resource + ". Scaling down reduces available compute capacity.";
            warning = "Ensure remaining replicas can handle ongoing workload traffic.";
        } else if (verb.equals("rollout")) {
            riskLevel = "MEDIUM";
            impact = "Triggers a rolling restart or revision update for " + resource + ". Pods will be terminated and recreated sequentially.";
            warning = "Ensure readiness probes are configured so traffic is routed only to ready pods.";
        } else if (verb.equals("apply") || verb.equals("create") || verb.equals("replace") || verb.equals("patch")) {
            riskLevel = "HIGH";
            impact = "Modifies live cluster configuration manifest for " + resource + ". Live spec changes take effect immediately.";
            warning = "Incorrect manifest fields can cause workload crash loops or routing failures.";
        } else if (verb.equals("exec") || verb.equals("attach")) {
            riskLevel = "MEDIUM";
            impact = "Opens an interactive execution session inside container pod " + resource + ".";
            warning = "Commands run inside the container can alter internal file systems or environment variables.";
        } else if (verb.equals("drain") || verb.equals("cordon") || verb.equals("taint")) {
            riskLevel = "CRITICAL";
            impact = "Modifies node scheduling status for " + resource + ". Draining evicts all running pods from the node.";
            warning = "Ensure cluster has sufficient spare node capacity to accept evicted workloads.";
        } else {
            impact = "Modifies cluster resource " + resource + " using verb '" + verb + "'.";
            warning = "Executes state-changing operation on the cluster.";
        }

        return new CommandExplanationDto(trimmed, "WRITE", riskLevel, verb, resource, impact, warning);
    }

    public void validateExecutionPermission(String executionMode, String commandString, boolean isConfirmed) {
        boolean isWrite = isWriteCommand(commandString);
        if (!isWrite) {
            return; // Read commands always permitted
        }

        String mode = executionMode != null ? executionMode : "READ_ONLY";

        if ("READ_ONLY".equalsIgnoreCase(mode)) {
            throw new SecurityException("Command Execution Blocked: KubeMate is in Strict READ-ONLY mode. Write operation '" + commandString + "' is rejected. Switch profile mode to Read-Write in settings to enable write actions.");
        }

        if ("READ_WRITE_CONFIRMED".equalsIgnoreCase(mode) && !isConfirmed) {
            throw new SecurityException("Command Execution Blocked: Write action '" + commandString + "' requires explicit Safety Guard Confirmation.");
        }
    }

    private String extractVerb(String lowerCommand) {
        for (String verb : WRITE_VERBS) {
            if (lowerCommand.contains(" " + verb + " ") || lowerCommand.startsWith("kubectl " + verb) || lowerCommand.startsWith(verb + " ")) {
                return verb;
            }
        }
        if (lowerCommand.contains("get")) return "get";
        if (lowerCommand.contains("describe")) return "describe";
        if (lowerCommand.contains("logs")) return "logs";
        if (lowerCommand.contains("top")) return "top";
        return "inspect";
    }

    private String extractResource(String command) {
        String[] parts = command.trim().split("\\s+");
        for (int i = 0; i < parts.length - 1; i++) {
            String p = parts[i].toLowerCase();
            if (p.equals("pod") || p.equals("pods") || p.equals("deployment") || p.equals("deployments") ||
                p.equals("service") || p.equals("svc") || p.equals("node") || p.equals("nodes") || p.equals("configmap")) {
                return p + "/" + parts[i + 1];
            }
        }
        return "cluster resource";
    }
}
