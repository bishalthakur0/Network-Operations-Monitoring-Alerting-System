package com.nomas.service;

import com.nomas.model.*;
import com.nomas.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

@Service
@Slf4j
@RequiredArgsConstructor
public class DataSimulationEngine implements CommandLineRunner {

    private final UserRepository userRepository;
    private final HostRepository hostRepository;
    private final NetworkMetricRepository metricRepository;
    private final ServiceCheckRepository serviceCheckRepository;
    private final AlertRepository alertRepository;
    private final IncidentRepository incidentRepository;
    private final PasswordEncoder passwordEncoder;
    private final Random random = new Random();

    @Override
    public void run(String... args) throws Exception {
        log.info("Checking database seeding status...");
        if (userRepository.count() == 0) {
            seedDatabase();
        } else {
            log.info("Database already contains data. Skipping seed.");
        }
    }

    private void seedDatabase() {
        log.info("Seeding database with default users, hosts, and 24 hours of historical metrics...");

        // 1. Seed Users
        User admin = User.builder()
                .username("admin")
                .password(passwordEncoder.encode("admin123"))
                .role("ROLE_ADMIN")
                .build();
        userRepository.save(admin);

        User operator = User.builder()
                .username("operator")
                .password(passwordEncoder.encode("operator123"))
                .role("ROLE_OPERATOR")
                .build();
        userRepository.save(operator);
        log.info("Seeded users (admin/admin123, operator/operator123).");

        // 2. Seed Hosts
        List<Host> hosts = new ArrayList<>();

        hosts.add(Host.builder()
                .name("Google Public DNS")
                .ipAddress("8.8.8.8")
                .environment("PRODUCTION")
                .status("ONLINE")
                .monitorPing(true)
                .uptimeMinutes(1440L)
                .downtimeMinutes(0L)
                .build());

        hosts.add(Host.builder()
                .name("Cloudflare DNS")
                .ipAddress("1.1.1.1")
                .environment("PRODUCTION")
                .status("ONLINE")
                .monitorPing(true)
                .uptimeMinutes(1435L)
                .downtimeMinutes(5L)
                .build());

        hosts.add(Host.builder()
                .name("Corporate Portal (HTTP)")
                .ipAddress("192.0.2.10")
                .environment("PRODUCTION")
                .status("ONLINE")
                .monitorPing(true)
                .monitorHttp(true)
                .httpPath("https://httpbin.org/status/200") // points to a real URL, fallback simulated
                .uptimeMinutes(1410L)
                .downtimeMinutes(30L)
                .build());

        hosts.add(Host.builder()
                .name("Staging PostgreSQL DB")
                .ipAddress("192.0.2.11")
                .environment("STAGING")
                .status("ONLINE")
                .monitorPing(true)
                .monitorDatabase(true)
                .databasePort(5432)
                .uptimeMinutes(1438L)
                .downtimeMinutes(2L)
                .build());

        hosts.add(Host.builder()
                .name("Legacy CentOS Server")
                .ipAddress("192.0.2.12")
                .environment("DEVELOPMENT")
                .status("OFFLINE")
                .monitorPing(true)
                .monitorSsh(true)
                .uptimeMinutes(1200L)
                .downtimeMinutes(240L)
                .build());

        hosts = hostRepository.saveAll(hosts);
        log.info("Seeded 5 default hosts.");

        // 3. Seed 24 Hours of historical Network Metrics
        LocalDateTime now = LocalDateTime.now();
        List<NetworkMetric> metricsList = new ArrayList<>();
        List<ServiceCheck> serviceCheckList = new ArrayList<>();

        log.info("Generating 24-hour historical logs (this may take a few seconds)...");
        for (Host host : hosts) {
            // Generate data point every 15 minutes (96 points per host)
            for (int i = 96; i >= 0; i--) {
                LocalDateTime dataTime = now.minusMinutes(i * 15L);
                
                boolean isLegacyHost = host.getName().contains("Legacy");
                boolean isDown = isLegacyHost && i <= 16; // Legacy server went down 4 hours ago (16 * 15m = 240m)

                double latency;
                double packetLoss = 0.0;

                if (isDown) {
                    latency = 0.0;
                    packetLoss = 100.0;
                } else {
                    // Normal fluctuations
                    if (host.getIpAddress().equals("8.8.8.8") || host.getIpAddress().equals("1.1.1.1")) {
                        latency = 12.0 + random.nextDouble() * 10.0;
                    } else if (host.getName().contains("DB")) {
                        latency = 2.0 + random.nextDouble() * 5.0;
                    } else {
                        latency = 25.0 + random.nextDouble() * 30.0;
                    }

                    // Add random latency spikes (e.g. 2% chance)
                    if (random.nextDouble() > 0.98) {
                        latency += 200 + random.nextInt(150);
                        packetLoss = 5.0 + random.nextInt(15);
                    }
                }

                NetworkMetric metric = NetworkMetric.builder()
                        .host(host)
                        .timestamp(dataTime)
                        .latencyMs(latency)
                        .packetLossPercent(packetLoss)
                        .build();
                metricsList.add(metric);

                // Add Service checks where applicable
                if (host.getMonitorHttp()) {
                    serviceCheckList.add(ServiceCheck.builder()
                            .host(host)
                            .serviceName("HTTP")
                            .isUp(!isDown)
                            .responseTimeMs(isDown ? 0.0 : (40.0 + random.nextDouble() * 60.0))
                            .timestamp(dataTime)
                            .build());
                }
                if (host.getMonitorDatabase()) {
                    serviceCheckList.add(ServiceCheck.builder()
                            .host(host)
                            .serviceName("DATABASE")
                            .isUp(!isDown)
                            .responseTimeMs(isDown ? 0.0 : (2.0 + random.nextDouble() * 10.0))
                            .timestamp(dataTime)
                            .build());
                }
                if (host.getMonitorSsh()) {
                    serviceCheckList.add(ServiceCheck.builder()
                            .host(host)
                            .serviceName("SSH")
                            .isUp(!isDown)
                            .responseTimeMs(isDown ? 0.0 : (10.0 + random.nextDouble() * 15.0))
                            .timestamp(dataTime)
                            .build());
                }
            }
        }
        metricRepository.saveAll(metricsList);
        serviceCheckRepository.saveAll(serviceCheckList);
        log.info("Successfully generated historical charts database.");

        // 4. Seed an Active Critical Incident
        Host legacyHost = hosts.stream()
                .filter(h -> h.getName().contains("Legacy"))
                .findFirst().orElse(null);

        if (legacyHost != null) {
            Alert alert = Alert.builder()
                    .host(legacyHost)
                    .severity("CRITICAL")
                    .message("Host is unreachable (100% packet loss)")
                    .timestamp(now.minusHours(4))
                    .isResolved(false)
                    .build();
            alert = alertRepository.save(alert);

            Incident incident = Incident.builder()
                    .host(legacyHost)
                    .alert(alert)
                    .status("OPEN")
                    .rootCause("Hardware failure in rack development-B")
                    .resolutionNotes("Technician dispatched to check power supply and switch port status.")
                    .createdAt(now.minusHours(4))
                    .updatedAt(now.minusHours(3))
                    .build();
            incidentRepository.save(incident);
            log.info("Seeded active Incident for host: Legacy CentOS Server.");
        }
    }
}
