package com.axon.controller;

import com.axon.model.ServiceHealthDto;
import com.axon.service.StorageService;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/health")
@CrossOrigin(origins = "*")
public class HealthController {

    private final StorageService storageService;

    public HealthController(StorageService storageService) {
        this.storageService = storageService;
    }

    @GetMapping("/services")
    public List<ServiceHealthDto> getServicesHealth() {
        List<ServiceHealthDto> healthList = new ArrayList<>();

        // KubeMate check
        long start = System.currentTimeMillis();
        List<?> kubeProfiles = storageService.readList("kubemate", "profiles.json", Object.class);
        long latency = System.currentTimeMillis() - start;
        healthList.add(new ServiceHealthDto(
                "kubemate", 
                kubeProfiles.isEmpty() ? "UNKNOWN" : "UP", 
                latency, 
                kubeProfiles.size() + " profiles configured"
        ));

        // JenX check
        start = System.currentTimeMillis();
        List<?> jenxConfigs = storageService.readList("jenx", "configs.json", Object.class);
        latency = System.currentTimeMillis() - start;
        healthList.add(new ServiceHealthDto(
                "jenx", 
                jenxConfigs.isEmpty() ? "UNKNOWN" : "UP", 
                latency, 
                jenxConfigs.size() + " Jenkins servers"
        ));

        // Zowe check
        start = System.currentTimeMillis();
        List<?> zoweProfiles = storageService.readList("zowe", "profiles.json", Object.class);
        latency = System.currentTimeMillis() - start;
        healthList.add(new ServiceHealthDto(
                "zowe", 
                zoweProfiles.isEmpty() ? "UNKNOWN" : "UP", 
                latency, 
                zoweProfiles.size() + " Zowe profiles"
        ));

        // Lora check
        start = System.currentTimeMillis();
        List<?> loraProfiles = storageService.readList("lora", "profiles.json", Object.class);
        latency = System.currentTimeMillis() - start;
        healthList.add(new ServiceHealthDto(
                "lora", 
                loraProfiles.isEmpty() ? "UNKNOWN" : "UP", 
                latency, 
                loraProfiles.size() + " log profiles"
        ));

        return healthList;
    }
}
