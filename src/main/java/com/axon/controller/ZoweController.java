package com.axon.controller;

import com.axon.model.*;
import com.axon.service.StorageService;
import com.axon.service.ZoweService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/zowe")
@CrossOrigin(origins = "*")
public class ZoweController {

    private static final String MODULE = "zowe";
    private static final String FILE_PROFILES = "profiles.json";
    private static final String FILE_DATASETS = "datasets.json";
    private static final String FILE_JOBS     = "jobs.json";

    @Autowired private StorageService storage;
    @Autowired private ZoweService zoweService;

    // ─── PROFILES ───────────────────────────────────────────────────────────────

    @GetMapping("/profiles")
    public ResponseEntity<List<ZoweProfile>> getProfiles() {
        List<ZoweProfile> profiles = storage.readList(MODULE, FILE_PROFILES, ZoweProfile.class);
        // Mask passwords
        profiles.forEach(p -> p.setPassword("****"));
        return ResponseEntity.ok(profiles);
    }

    @PostMapping("/profiles")
    public ResponseEntity<ZoweProfile> createProfile(@RequestBody ZoweProfile profile) {
        List<ZoweProfile> profiles = storage.readList(MODULE, FILE_PROFILES, ZoweProfile.class);
        profile.setId(UUID.randomUUID().toString());
        profile.setCreatedAt(Instant.now().toString());
        profile.setConnectionStatus("untested");
        profiles.add(profile);
        storage.writeList(MODULE, FILE_PROFILES, profiles);
        return ResponseEntity.ok(profile);
    }

    @PutMapping("/profiles/{id}")
    public ResponseEntity<ZoweProfile> updateProfile(@PathVariable String id, @RequestBody ZoweProfile updated) {
        List<ZoweProfile> profiles = storage.readList(MODULE, FILE_PROFILES, ZoweProfile.class);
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
        List<ZoweProfile> profiles = storage.readList(MODULE, FILE_PROFILES, ZoweProfile.class);
        profiles.removeIf(p -> id.equals(p.getId()));
        storage.writeList(MODULE, FILE_PROFILES, profiles);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/profiles/{id}/test")
    public ResponseEntity<Map<String, Object>> testProfile(@PathVariable String id) {
        List<ZoweProfile> profiles = storage.readList(MODULE, FILE_PROFILES, ZoweProfile.class);
        ZoweProfile profile = profiles.stream().filter(p -> id.equals(p.getId())).findFirst().orElse(null);

        Map<String, Object> resp = new LinkedHashMap<>();
        if (profile == null) {
            resp.put("ok", false);
            resp.put("message", "Profile not found");
            return ResponseEntity.status(404).body(resp);
        }

        String cmd = "zowe zos-files list data-set \"" + profile.getUsername() + ".*\" --rfj";
        ZoweService.CommandResult res = zoweService.executeZoweCli(cmd);

        if (res.ok || res.exitCode == 0) {
            profile.setConnectionStatus("ok");
            profile.setConnectionMessage("Connected to z/OSMF at " + profile.getHost());
            resp.put("ok", true);
            resp.put("message", "Connected successfully");
        } else {
            profile.setConnectionStatus("error");
            profile.setConnectionMessage(res.stderr.isBlank() ? res.stdout : res.stderr);
            resp.put("ok", false);
            resp.put("message", profile.getConnectionMessage());
        }

        storage.writeList(MODULE, FILE_PROFILES, profiles);
        resp.put("fullCommand", res.fullCommand);
        resp.put("stdout", res.stdout);
        return ResponseEntity.ok(resp);
    }

    // ─── DATA SETS (zos-files) ──────────────────────────────────────────────────

    @GetMapping("/datasets")
    public ResponseEntity<Map<String, Object>> listDatasets(@RequestParam(defaultValue = "*") String pattern) {
        String cmd = "zowe zos-files list data-set \"" + pattern + "\" --rfj";
        ZoweService.CommandResult res = zoweService.executeZoweCli(cmd);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("pattern", pattern);
        response.put("fullCommand", res.fullCommand);
        response.put("ok", res.ok);
        response.put("stdout", res.stdout);
        response.put("stderr", res.stderr);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/datasets/content")
    public ResponseEntity<Map<String, Object>> getDatasetContent(
            @RequestParam String dsn,
            @RequestParam(required = false) String member) {
        
        String target = (member != null && !member.isBlank()) ? dsn + "(" + member + ")" : dsn;
        String cmd = "zowe zos-files view data-set \"" + target + "\" --rfj";
        ZoweService.CommandResult res = zoweService.executeZoweCli(cmd);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("dsn", dsn);
        response.put("member", member);
        response.put("fullCommand", res.fullCommand);
        response.put("ok", res.ok);
        response.put("content", res.stdout);

        return ResponseEntity.ok(response);
    }

    // ─── JES JOBS (zos-jobs) ────────────────────────────────────────────────────

    @GetMapping("/jobs")
    public ResponseEntity<Map<String, Object>> listJobs(
            @RequestParam(required = false, defaultValue = "*") String owner,
            @RequestParam(required = false) String prefix) {

        StringBuilder cmd = new StringBuilder("zowe zos-jobs list jobs --owner \"").append(owner).append("\"");
        if (prefix != null && !prefix.isBlank()) {
            cmd.append(" --prefix \"").append(prefix).append("\"");
        }
        cmd.append(" --rfj");

        ZoweService.CommandResult res = zoweService.executeZoweCli(cmd.toString());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("owner", owner);
        response.put("prefix", prefix);
        response.put("fullCommand", res.fullCommand);
        response.put("ok", res.ok);
        response.put("stdout", res.stdout);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/jobs/submit")
    public ResponseEntity<Map<String, Object>> submitJcl(@RequestBody Map<String, String> req) {
        String dsn = req.get("dsn");
        String jclText = req.get("jcl");

        String cmd;
        if (dsn != null && !dsn.isBlank()) {
            cmd = "zowe zos-jobs submit data-set \"" + dsn + "\" --rfj";
        } else {
            cmd = "zowe zos-jobs submit stdin --rfj";
        }

        ZoweService.CommandResult res = zoweService.executeZoweCli(cmd);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("fullCommand", res.fullCommand);
        response.put("ok", res.ok);
        response.put("stdout", res.stdout);
        response.put("stderr", res.stderr);

        return ResponseEntity.ok(response);
    }

    // ─── CONSOLE & TSO ──────────────────────────────────────────────────────────

    @PostMapping("/console")
    public ResponseEntity<Map<String, Object>> issueConsoleCommand(@RequestBody Map<String, String> req) {
        String command = req.get("command");
        String cmd = "zowe zos-console issue command \"" + command + "\" --rfj";
        ZoweService.CommandResult res = zoweService.executeZoweCli(cmd);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("command", command);
        response.put("fullCommand", res.fullCommand);
        response.put("ok", res.ok);
        response.put("stdout", res.stdout);

        return ResponseEntity.ok(response);
    }

    // ─── RAW CLI EXECUTION ──────────────────────────────────────────────────────

    @PostMapping("/cli/execute")
    public ResponseEntity<ZoweService.CommandResult> executeRawCli(@RequestBody ZoweCommandRequest req) {
        String fullCmd = req.getCommand();
        if (fullCmd == null || fullCmd.isBlank()) {
            fullCmd = "zowe --version";
        }
        if (!fullCmd.startsWith("zowe ")) {
            fullCmd = "zowe " + fullCmd;
        }
        return ResponseEntity.ok(zoweService.executeZoweCli(fullCmd));
    }
}
