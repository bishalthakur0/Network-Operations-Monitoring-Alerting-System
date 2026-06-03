package com.nomas.controller;

import com.nomas.model.AutomationLog;
import com.nomas.model.Host;
import com.nomas.repository.HostRepository;
import com.nomas.service.AutomationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/automation")
@RequiredArgsConstructor
public class AutomationController {

    private final AutomationService automationService;
    private final HostRepository hostRepository;

    @GetMapping("/logs")
    public ResponseEntity<List<AutomationLog>> getLogs() {
        return ResponseEntity.ok(automationService.getRecentLogs());
    }

    @PostMapping("/trigger")
    public ResponseEntity<AutomationLog> triggerRemediation(
            @RequestParam Long hostId,
            @RequestParam String scriptName) {
        
        Host host = hostRepository.findById(hostId).orElse(null);
        if (host == null) {
            return ResponseEntity.notFound().build();
        }

        AutomationLog log = automationService.triggerRemediation(host, scriptName);
        return ResponseEntity.ok(log);
    }
}
