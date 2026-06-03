package com.nomas.service;

import com.nomas.model.Alert;
import com.nomas.model.Host;
import com.nomas.model.Incident;
import com.nomas.repository.IncidentRepository;
import com.nomas.websocket.NomasWebSocketHandler;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@Slf4j
public class IncidentService {

    private final IncidentRepository incidentRepository;
    private final NomasWebSocketHandler webSocketHandler;

    // Use @Lazy constructor injection to avoid circular dependency since AlertService calls IncidentService
    public IncidentService(IncidentRepository incidentRepository, NomasWebSocketHandler webSocketHandler) {
        this.incidentRepository = incidentRepository;
        this.webSocketHandler = webSocketHandler;
    }

    public List<Incident> getActiveIncidents() {
        return incidentRepository.findByStatusNotOrderByCreatedAtDesc("CLOSED");
    }

    public List<Incident> getAllIncidents() {
        return incidentRepository.findTop50ByOrderByCreatedAtDesc();
    }

    @Transactional
    public Incident createIncident(Host host, Alert alert) {
        // Check if an open incident already exists for this alert/host
        List<Incident> active = getActiveIncidents();
        for (Incident inc : active) {
            if (inc.getHost().getId().equals(host.getId()) && inc.getAlert() != null && inc.getAlert().getId().equals(alert.getId())) {
                return inc;
            }
        }

        Incident incident = Incident.builder()
                .host(host)
                .alert(alert)
                .status("OPEN")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .rootCause("Awaiting investigation")
                .resolutionNotes("")
                .build();

        incident = incidentRepository.save(incident);
        log.info("INCIDENT CREATED: Host: {}, Alert: {}", host.getName(), alert.getMessage());

        // Broadcast to WebSocket
        Map<String, Object> wsMsg = new HashMap<>();
        wsMsg.put("type", "INCIDENT_CREATED");
        wsMsg.put("data", incident);
        webSocketHandler.broadcast(wsMsg);

        return incident;
    }

    @Transactional
    public void resolveIncidentForAlert(Alert alert) {
        List<Incident> incidents = getActiveIncidents();
        for (Incident inc : incidents) {
            if (inc.getAlert() != null && inc.getAlert().getId().equals(alert.getId())) {
                inc.setStatus("RESOLVED");
                inc.setResolutionNotes("Auto-resolved when critical alert cleared.");
                inc.setUpdatedAt(LocalDateTime.now());
                incidentRepository.save(inc);

                // Broadcast
                Map<String, Object> wsMsg = new HashMap<>();
                wsMsg.put("type", "INCIDENT_UPDATED");
                wsMsg.put("data", inc);
                webSocketHandler.broadcast(wsMsg);
            }
        }
    }

    @Transactional
    public Incident updateIncident(Long id, String status, String rootCause, String resolutionNotes) {
        Optional<Incident> opt = incidentRepository.findById(id);
        if (opt.isEmpty()) {
            throw new IllegalArgumentException("Incident not found with ID " + id);
        }

        Incident inc = opt.get();
        if (status != null) inc.setStatus(status.toUpperCase());
        if (rootCause != null) inc.setRootCause(rootCause);
        if (resolutionNotes != null) inc.setResolutionNotes(resolutionNotes);
        inc.setUpdatedAt(LocalDateTime.now());

        inc = incidentRepository.save(inc);
        log.info("INCIDENT UPDATED: ID {}, status {}", id, status);

        // Broadcast
        Map<String, Object> wsMsg = new HashMap<>();
        wsMsg.put("type", "INCIDENT_UPDATED");
        wsMsg.put("data", inc);
        webSocketHandler.broadcast(wsMsg);

        return inc;
    }
}
