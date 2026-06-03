package com.nomas.service;

import com.nomas.model.Alert;
import com.nomas.model.Host;
import com.nomas.repository.AlertRepository;
import com.nomas.websocket.NomasWebSocketHandler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
@RequiredArgsConstructor
public class AlertService {

    private final AlertRepository alertRepository;
    private final MailService mailService;
    private final TelegramService telegramService;
    private final NomasWebSocketHandler webSocketHandler;
    private final IncidentService incidentService;
    private final AutomationService automationService;

    public List<Alert> getActiveAlerts() {
        return alertRepository.findByIsResolvedFalseOrderByTimestampDesc();
    }

    public List<Alert> getAllAlerts() {
        return alertRepository.findTop50ByOrderByTimestampDesc();
    }

    @Transactional
    public Alert triggerAlert(Host host, String severity, String message) {
        // Prevent duplicate unresolved alerts of the same severity and message for the same host
        List<Alert> active = alertRepository.findByIsResolvedFalseOrderByTimestampDesc();
        for (Alert a : active) {
            if (a.getHost().getId().equals(host.getId()) && a.getSeverity().equals(severity) && a.getMessage().equals(message)) {
                return a; // Already triggered
            }
        }

        Alert alert = Alert.builder()
                .host(host)
                .severity(severity)
                .message(message)
                .timestamp(LocalDateTime.now())
                .isResolved(false)
                .build();

        alert = alertRepository.save(alert);
        log.warn("ALERT TRIGGERED: [{}] Host {} - {}", severity, host.getName(), message);

        // Notify
        String emailBody = String.format("NOMAS Alert Notification\n\nHost: %s (%s)\nSeverity: %s\nMessage: %s\nTime: %s",
                host.getName(), host.getIpAddress(), severity, message, alert.getTimestamp());
        mailService.sendAlertEmail("admin@company.com", "[" + severity + "] NOMAS Outage Alert: " + host.getName(), emailBody);
        telegramService.sendTelegramAlert(String.format("[%s] Outage Alert: %s - %s", severity, host.getName(), message));

        // Real-time broadcast
        Map<String, Object> wsMsg = new HashMap<>();
        wsMsg.put("type", "ALERT_TRIGGERED");
        wsMsg.put("data", alert);
        webSocketHandler.broadcast(wsMsg);

        // Auto-create incident for CRITICAL alerts
        if ("CRITICAL".equalsIgnoreCase(severity)) {
            incidentService.createIncident(host, alert);
            
            // Auto-remediation trigger
            try {
                if (host.getMonitorHttp()) {
                    automationService.triggerRemediation(host, "restart-nginx");
                } else if (host.getMonitorDatabase()) {
                    automationService.triggerRemediation(host, "restart-postgresql");
                } else {
                    automationService.triggerRemediation(host, "clear-temp-files");
                }
            } catch (Exception e) {
                log.error("Failed to fire auto-remediation workflow", e);
            }
        }

        return alert;
    }

    @Transactional
    public void resolveAlertsForHost(Host host, String messagePattern) {
        List<Alert> active = alertRepository.findByIsResolvedFalseOrderByTimestampDesc();
        for (Alert alert : active) {
            if (alert.getHost().getId().equals(host.getId()) && alert.getMessage().contains(messagePattern)) {
                resolveAlert(alert);
            }
        }
    }

    @Transactional
    public void resolveAlert(Alert alert) {
        if (alert.getIsResolved()) return;

        alert.setIsResolved(true);
        alert.setResolvedAt(LocalDateTime.now());
        alert = alertRepository.save(alert);
        log.info("ALERT RESOLVED: Host {} - {}", alert.getHost().getName(), alert.getMessage());

        // Auto-resolve corresponding incidents
        incidentService.resolveIncidentForAlert(alert);

        // Real-time broadcast
        Map<String, Object> wsMsg = new HashMap<>();
        wsMsg.put("type", "ALERT_RESOLVED");
        wsMsg.put("data", alert);
        webSocketHandler.broadcast(wsMsg);
    }
}
