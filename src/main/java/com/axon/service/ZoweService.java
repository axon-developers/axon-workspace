package com.axon.service;

import com.axon.model.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.logging.Logger;

@Service
public class ZoweService {

    private static final Logger log = Logger.getLogger(ZoweService.class.getName());
    private final ObjectMapper objectMapper = new ObjectMapper();

    public static class CommandResult {
        public boolean ok;
        public String fullCommand;
        public String stdout;
        public String stderr;
        public int exitCode;
        public Object parsedJson;

        public CommandResult() {}
    }

    /**
     * Execute a Zowe CLI command string safely via ProcessBuilder.
     */
    public CommandResult executeZoweCli(String fullCmd) {
        CommandResult res = new CommandResult();
        res.fullCommand = fullCmd;

        try {
            List<String> cmdList = new ArrayList<>();
            if (System.getProperty("os.name").toLowerCase().contains("win")) {
                cmdList.add("cmd.exe");
                cmdList.add("/c");
                cmdList.add(fullCmd);
            } else {
                cmdList.add("/bin/sh");
                cmdList.add("-c");
                cmdList.add(fullCmd);
            }

            ProcessBuilder pb = new ProcessBuilder(cmdList);
            Process proc = pb.start();

            StringBuilder outSb = new StringBuilder();
            StringBuilder errSb = new StringBuilder();

            try (BufferedReader reader = new BufferedReader(new InputStreamReader(proc.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    outSb.append(line).append("\n");
                }
            }

            try (BufferedReader reader = new BufferedReader(new InputStreamReader(proc.getErrorStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    errSb.append(line).append("\n");
                }
            }

            res.exitCode = proc.waitFor();
            res.stdout = outSb.toString().trim();
            res.stderr = errSb.toString().trim();
            res.ok = (res.exitCode == 0);

            // Attempt to parse JSON if output contains JSON structure
            if (res.stdout.startsWith("{") || res.stdout.startsWith("[")) {
                try {
                    res.parsedJson = objectMapper.readValue(res.stdout, Object.class);
                } catch (Exception ignored) {}
            }

        } catch (Exception e) {
            res.ok = false;
            res.exitCode = -1;
            res.stderr = "Execution error: " + e.getMessage();
        }

        return res;
    }

    /**
     * Preview CLI command string for UI before execution.
     */
    public String buildPreviewCommand(String category, String action, String target, Map<String, String> opts) {
        StringBuilder sb = new StringBuilder("zowe ");
        sb.append(category).append(" ").append(action);
        if (target != null && !target.isBlank()) {
            sb.append(" \"").append(target).append("\"");
        }
        if (opts != null) {
            opts.forEach((k, v) -> {
                if (v != null && !v.isBlank()) {
                    sb.append(" --").append(k).append(" \"").append(v).append("\"");
                } else {
                    sb.append(" --").append(k);
                }
            });
        }
        sb.append(" --rfj");
        return sb.toString();
    }
}
