package com.axon.controller;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.*;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

@RestController
@RequestMapping("/api/backup")
@CrossOrigin(origins = "*")
public class BackupController {

    private final Path rootPath;

    public BackupController() {
        this.rootPath = Paths.get(System.getProperty("user.home"), ".axon");
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportData() throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos)) {
            if (Files.exists(rootPath)) {
                Files.walk(rootPath)
                        .filter(path -> !Files.isDirectory(path) && path.toString().endsWith(".json"))
                        .forEach(path -> {
                            String relativePath = rootPath.relativize(path).toString().replace("\\", "/");
                            try {
                                zos.putNextEntry(new ZipEntry(relativePath));
                                Files.copy(path, zos);
                                zos.closeEntry();
                            } catch (IOException e) {
                                System.err.println("Failed to zip " + relativePath + ": " + e.getMessage());
                            }
                        });
            }
        }

        String filename = "axon-backup-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss")) + ".zip";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(baos.toByteArray());
    }

    @PostMapping("/import")
    public ResponseEntity<Map<String, Object>> importData(@RequestParam("file") MultipartFile file) {
        Map<String, Object> response = new HashMap<>();
        if (file.isEmpty()) {
            response.put("success", false);
            response.put("message", "Uploaded backup ZIP file is empty.");
            return ResponseEntity.badRequest().body(response);
        }

        int restoredFilesCount = 0;
        try (ZipInputStream zis = new ZipInputStream(file.getInputStream())) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                if (entry.isDirectory() || !entry.getName().endsWith(".json")) {
                    zis.closeEntry();
                    continue;
                }

                Path targetFile = rootPath.resolve(entry.getName());
                Files.createDirectories(targetFile.getParent());
                Files.copy(zis, targetFile, StandardCopyOption.REPLACE_EXISTING);
                restoredFilesCount++;
                zis.closeEntry();
            }
            response.put("success", true);
            response.put("message", "Successfully restored " + restoredFilesCount + " data files from backup!");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", "Failed to restore backup: " + e.getMessage());
            return ResponseEntity.internalServerError().body(response);
        }
    }
}
