package com.nomas.service;

import com.nomas.model.AutomationLog;
import com.nomas.model.Host;
import com.nomas.repository.AutomationLogRepository;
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
public class AutomationService {

    private final AutomationLogRepository logRepository;
    private final NomasWebSocketHandler webSocketHandler;

    public List<AutomationLog> getRecentLogs() {
        return logRepository.findTop50ByOrderByTimestampDesc();
    }

    @Transactional
    public AutomationLog triggerRemediation(Host host, String scriptName) {
        log.info("Triggering auto-remediation script [{}] for host: {}", scriptName, host.getName());

        AutomationLog automationLog = AutomationLog.builder()
                .host(host)
                .actionTaken(scriptName)
                .status("TRIGGERED")
                .output("Initializing SSH secure link...\nExecuting command shell...")
                .timestamp(LocalDateTime.now())
                .build();
        automationLog = logRepository.save(automationLog);

        // Real-time broadcast of triggered state
        broadcastLogUpdate(automationLog);

        // Run simulation thread (async) to avoid blocking request thread
        final Long logId = automationLog.getId();
        new Thread(() -> {
            try {
                Thread.sleep(3000); // Simulate network execution lag
                executeScript(logId, scriptName);
            } catch (InterruptedException e) {
                log.error("Remediation execution interrupted", e);
            }
        }).start();

        return automationLog;
    }

    private void executeScript(Long logId, String scriptName) {
        AutomationLog autoLog = logRepository.findById(logId).orElse(null);
        if (autoLog == null) return;

        Host host = autoLog.getHost();
        StringBuilder sb = new StringBuilder();
        sb.append(String.format("[NOMAS-AUTOMATION] Connected to host %s (%s) successfully.\n", host.getName(), host.getIpAddress()));
        sb.append(String.format("[NOMAS-AUTOMATION] Executing script: /etc/nomas/remediation/%s.sh\n", scriptName));
        sb.append("[NOMAS-AUTOMATION] Log tail output:\n");
        sb.append("--------------------------------------------------\n");

        boolean success = true;

        if ("restart-nginx".equalsIgnoreCase(scriptName)) {
            sb.append("Stopping nginx service... [OK]\n");
            sb.append("Configuring nginx syntax check... syntax is ok, test is successful\n");
            sb.append("Starting nginx daemon... [OK]\n");
            sb.append("Active status check: nginx.service is active (running)\n");
        } else if ("restart-postgresql".equalsIgnoreCase(scriptName)) {
            sb.append("Checking postgres server state... unresponsive\n");
            sb.append("Executing recovery sequence: systemctl restart postgresql\n");
            sb.append("Verifying data locks... lock file cleared.\n");
            sb.append("PostgreSQL Database Server - Started successfully (port 5432)\n");
        } else if ("clear-temp-files".equalsIgnoreCase(scriptName)) {
            sb.append("Scanning partition /var/tmp ... found 2.4 GB unlinked assets.\n");
            sb.append("Executing clean command: rm -rf /var/tmp/*\n");
            sb.append("Reclaiming filesystem sectors... Done.\n");
            sb.append("Free disk space increased from 82% to 94%.\n");
        } else {
            // General TCP restart mock
            sb.append("Sending SIGTERM signal to service...\n");
            sb.append("Service stopped. Spawning process daemon...\n");
            sb.append("Verifying port bind connection... SUCCESS.\n");
        }

        sb.append("--------------------------------------------------\n");
        sb.append(String.format("[NOMAS-AUTOMATION] Script terminated with exit code: 0\n"));
        sb.append("[NOMAS-AUTOMATION] Execution SUCCESS.");

        autoLog.setStatus("SUCCESS");
        autoLog.setOutput(sb.toString());
        autoLog = logRepository.save(autoLog);
        log.info("Auto-remediation script [{}] completed successfully.", scriptName);

        // Broadcast success update
        broadcastLogUpdate(autoLog);
    }

    private void broadcastLogUpdate(AutomationLog logItem) {
        Map<String, Object> wsMsg = new HashMap<>();
        wsMsg.put("type", "AUTOMATION_LOGGED");
        wsMsg.put("data", logItem);
        webSocketHandler.broadcast(wsMsg);
    }
}
