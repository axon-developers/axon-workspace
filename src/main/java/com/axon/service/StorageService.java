package com.axon.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.type.CollectionType;
import org.springframework.stereotype.Service;
import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;

@Service
public class StorageService {

    private final ObjectMapper objectMapper;
    private final Path rootPath;

    public StorageService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.rootPath = Paths.get(System.getProperty("user.home"), ".axon");
    }

    @PostConstruct
    public void init() {
        try {
            if (!Files.exists(rootPath)) {
                Files.createDirectories(rootPath);
            }
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize .axon base directory", e);
        }
    }

    public <T> List<T> readList(String moduleName, String fileName, Class<T> clazz) {
        Path modulePath = rootPath.resolve(moduleName);
        Path filePath = modulePath.resolve(fileName);
        
        if (!Files.exists(filePath)) {
            return new ArrayList<>();
        }

        try {
            CollectionType listType = objectMapper.getTypeFactory().constructCollectionType(ArrayList.class, clazz);
            return objectMapper.readValue(filePath.toFile(), listType);
        } catch (IOException e) {
            // Log error and return empty list rather than crashing
            System.err.println("Error reading list from " + filePath + ": " + e.getMessage());
            return new ArrayList<>();
        }
    }

    public <T> void writeList(String moduleName, String fileName, List<T> data) {
        Path modulePath = rootPath.resolve(moduleName);
        Path filePath = modulePath.resolve(fileName);

        try {
            if (!Files.exists(modulePath)) {
                Files.createDirectories(modulePath);
            }
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(filePath.toFile(), data);
        } catch (IOException e) {
            throw new RuntimeException("Failed to write data to file: " + filePath, e);
        }
    }

    public <T> T readObject(String moduleName, String fileName, Class<T> clazz, T defaultValue) {
        Path modulePath = rootPath.resolve(moduleName);
        Path filePath = modulePath.resolve(fileName);
        
        if (!Files.exists(filePath)) {
            return defaultValue;
        }

        try {
            return objectMapper.readValue(filePath.toFile(), clazz);
        } catch (IOException e) {
            System.err.println("Error reading object from " + filePath + ": " + e.getMessage());
            return defaultValue;
        }
    }

    public <T> void writeObject(String moduleName, String fileName, T data) {
        Path modulePath = rootPath.resolve(moduleName);
        Path filePath = modulePath.resolve(fileName);

        try {
            if (!Files.exists(modulePath)) {
                Files.createDirectories(modulePath);
            }
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(filePath.toFile(), data);
        } catch (IOException e) {
            throw new RuntimeException("Failed to write object to file: " + filePath, e);
        }
    }
}
