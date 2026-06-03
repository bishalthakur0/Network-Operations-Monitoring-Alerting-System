package com.nomas.controller;

import com.nomas.model.Incident;
import com.nomas.service.IncidentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/incidents")
@RequiredArgsConstructor
public class IncidentController {

    private final IncidentService incidentService;

    public record UpdateIncidentRequest(String status, String rootCause, String resolutionNotes) {}

    @GetMapping("/active")
    public ResponseEntity<List<Incident>> getActiveIncidents() {
        return ResponseEntity.ok(incidentService.getActiveIncidents());
    }

    @GetMapping("/history")
    public ResponseEntity<List<Incident>> getIncidentHistory() {
        return ResponseEntity.ok(incidentService.getAllIncidents());
    }

    @PutMapping("/{id}")
    public ResponseEntity<Incident> updateIncident(@PathVariable Long id, @RequestBody UpdateIncidentRequest request) {
        try {
            Incident updated = incidentService.updateIncident(id, request.status(), request.rootCause(), request.resolutionNotes());
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
