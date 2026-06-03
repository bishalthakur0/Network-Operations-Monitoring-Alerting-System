package com.nomas.service;

import com.nomas.model.Host;
import com.nomas.model.NetworkMetric;
import com.nomas.model.ServiceCheck;
import com.nomas.repository.HostRepository;
import com.nomas.repository.NetworkMetricRepository;
import com.nomas.repository.ServiceCheckRepository;
import com.nomas.websocket.NomasWebSocketHandler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URL;
import java.net.HttpURLConnection;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

@Service
@Slf4j
@RequiredArgsConstructor
public class MonitoringService {

    private final HostRepository hostRepository;
    private final NetworkMetricRepository metricRepository;
    private final ServiceCheckRepository serviceCheckRepository;
    private final AlertService alertService;
    private final NomasWebSocketHandler webSocketHandler;
    private final Random random = new Random();

    @Scheduled(fixedRate = 15000) // Run every 15 seconds
    @Transactional
    public void executeMonitoringCycle() {
        log.info("Starting monitoring cycle...");
        List<Host> hosts = hostRepository.findAll();
        
        for (Host host : hosts) {
            try {
                monitorHost(host);
            } catch (Exception e) {
                log.error("Failed to monitor host: {}", host.getName(), e);
            }
        }
        log.info("Monitoring cycle completed.");
    }

    private void monitorHost(Host host) {
        boolean isPingOk = true;
        double latencySum = 0;
        int successfulPings = 0;
        int pingAttempts = 4;

        // 1. Ping Check
        if (host.getMonitorPing()) {
            for (int i = 0; i < pingAttempts; i++) {
                long start = System.currentTimeMillis();
                boolean reachable = false;
                try {
                    // Try real ping first
                    if (!host.getIpAddress().contains("example") && !host.getIpAddress().startsWith("192.0.2.")) {
                        InetAddress address = InetAddress.getByName(host.getIpAddress());
                        reachable = address.isReachable(1500);
                    } else {
                        // Mock IP address: simulate latency
                        reachable = random.nextDouble() > 0.05; // 5% outage chance
                        Thread.sleep(random.nextInt(50));
                    }
                } catch (Exception e) {
                    reachable = false;
                }

                long elapsed = System.currentTimeMillis() - start;
                if (reachable) {
                    successfulPings++;
                    latencySum += elapsed;
                }
            }

            double packetLoss = ((double) (pingAttempts - successfulPings) / pingAttempts) * 100.0;
            double avgLatency = successfulPings > 0 ? (latencySum / successfulPings) : 0.0;

            // In case of simulated fluctuations for demo purposes
            if (host.getIpAddress().startsWith("192.0.2.") || host.getIpAddress().contains("example")) {
                // If it is a simulated host, add some realistic base latency
                if (host.getName().contains("Database")) {
                    avgLatency = 5.0 + random.nextDouble() * 15.0; // DB usually local/fast
                } else {
                    avgLatency = 15.0 + random.nextDouble() * 60.0;
                }
                
                // Random warning simulation (e.g. latency spike)
                if (random.nextDouble() > 0.98) {
                    avgLatency += 300; // Latency spike
                }
            }

            // Save network metric
            NetworkMetric metric = NetworkMetric.builder()
                    .host(host)
                    .timestamp(LocalDateTime.now())
                    .latencyMs(avgLatency)
                    .packetLossPercent(packetLoss)
                    .build();
            metricRepository.save(metric);

            // Evaluate Alert Conditions
            if (packetLoss == 100.0) {
                isPingOk = false;
                alertService.triggerAlert(host, "CRITICAL", "Host is unreachable (100% packet loss)");
            } else {
                alertService.resolveAlertsForHost(host, "unreachable");

                if (packetLoss > 25.0) {
                    alertService.triggerAlert(host, "WARNING", "High packet loss: " + String.format("%.1f", packetLoss) + "%");
                } else {
                    alertService.resolveAlertsForHost(host, "packet loss");
                }

                if (avgLatency > 250.0) {
                    alertService.triggerAlert(host, "WARNING", "Latency threshold exceeded: " + String.format("%.1f", avgLatency) + "ms");
                } else {
                    alertService.resolveAlertsForHost(host, "latency");
                }
            }

            // Broadcast metric to WebSocket
            Map<String, Object> wsMsg = new HashMap<>();
            wsMsg.put("type", "METRIC_RECORDED");
            wsMsg.put("data", metric);
            webSocketHandler.broadcast(wsMsg);
        }

        // 2. Service Checks (HTTP, SSH, Database)
        boolean isHttpOk = true;
        if (host.getMonitorHttp()) {
            long start = System.currentTimeMillis();
            boolean success = false;
            try {
                if (host.getHttpPath() != null && host.getHttpPath().startsWith("http")) {
                    HttpURLConnection connection = (HttpURLConnection) new URL(host.getHttpPath()).openConnection();
                    connection.setRequestMethod("GET");
                    connection.setConnectTimeout(2000);
                    connection.setReadTimeout(2000);
                    int code = connection.getResponseCode();
                    success = (code >= 200 && code < 400);
                } else {
                    // Simulated http check
                    success = random.nextDouble() > 0.04;
                }
            } catch (Exception e) {
                success = false;
            }
            double elapsed = (double) (System.currentTimeMillis() - start);
            
            ServiceCheck check = ServiceCheck.builder()
                    .host(host)
                    .serviceName("HTTP")
                    .isUp(success)
                    .responseTimeMs(elapsed)
                    .timestamp(LocalDateTime.now())
                    .build();
            serviceCheckRepository.save(check);

            if (!success) {
                isHttpOk = false;
                alertService.triggerAlert(host, "CRITICAL", "HTTP Service is down");
            } else {
                alertService.resolveAlertsForHost(host, "HTTP Service");
            }
        }

        boolean isSshOk = true;
        if (host.getMonitorSsh()) {
            long start = System.currentTimeMillis();
            boolean success = testPort(host.getIpAddress(), 22);
            double elapsed = (double) (System.currentTimeMillis() - start);

            ServiceCheck check = ServiceCheck.builder()
                    .host(host)
                    .serviceName("SSH")
                    .isUp(success)
                    .responseTimeMs(elapsed)
                    .timestamp(LocalDateTime.now())
                    .build();
            serviceCheckRepository.save(check);

            if (!success) {
                isSshOk = false;
                alertService.triggerAlert(host, "WARNING", "SSH service (port 22) is unreachable");
            } else {
                alertService.resolveAlertsForHost(host, "SSH service");
            }
        }

        boolean isDbOk = true;
        if (host.getMonitorDatabase()) {
            long start = System.currentTimeMillis();
            int port = host.getDatabasePort() != null ? host.getDatabasePort() : 5432;
            boolean success = testPort(host.getIpAddress(), port);
            double elapsed = (double) (System.currentTimeMillis() - start);

            ServiceCheck check = ServiceCheck.builder()
                    .host(host)
                    .serviceName("DATABASE")
                    .isUp(success)
                    .responseTimeMs(elapsed)
                    .timestamp(LocalDateTime.now())
                    .build();
            serviceCheckRepository.save(check);

            if (!success) {
                isDbOk = false;
                alertService.triggerAlert(host, "CRITICAL", "Database service (port " + port + ") is offline");
            } else {
                alertService.resolveAlertsForHost(host, "Database service");
            }
        }

        // Determine final host status
        String oldStatus = host.getStatus();
        // Host is ONLINE if ping is ok AND services are ok (or not monitored)
        boolean overallOnline = isPingOk && isHttpOk && isSshOk && isDbOk;
        String newStatus = overallOnline ? "ONLINE" : "OFFLINE";

        host.setStatus(newStatus);

        // Update availability statistics (15 seconds = 0.25 mins, simplified to adding uptime/downtime)
        if ("ONLINE".equals(newStatus)) {
            host.setUptimeMinutes(host.getUptimeMinutes() + 1); // rough tracking
        } else {
            host.setDowntimeMinutes(host.getDowntimeMinutes() + 1);
        }

        hostRepository.save(host);

        // Broadcast host update if status changed or just to refresh dashboard uptime %
        Map<String, Object> wsMsg = new HashMap<>();
        wsMsg.put("type", "HOST_UPDATED");
        wsMsg.put("data", host);
        webSocketHandler.broadcast(wsMsg);
    }

    private boolean testPort(String host, int port) {
        if (host.startsWith("192.0.2.") || host.contains("example")) {
            // Mock host port check
            return random.nextDouble() > 0.03; // 3% fail rate
        }
        
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(host, port), 1500);
            return true;
        } catch (IOException e) {
            return false;
        }
    }
}
