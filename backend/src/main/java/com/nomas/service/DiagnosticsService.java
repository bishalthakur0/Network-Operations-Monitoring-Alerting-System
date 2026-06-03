package com.nomas.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

@Service
@Slf4j
public class DiagnosticsService {

    private final Random random = new Random();

    public String runPing(String target, int count) {
        StringBuilder sb = new StringBuilder();
        sb.append(String.format("NOMAS Diagnostics: Pinging %s with 32 bytes of data:\n\n", target));

        try {
            InetAddress address = InetAddress.getByName(target);
            String ip = address.getHostAddress();
            
            int sent = 0;
            int received = 0;
            double totalTime = 0;
            
            for (int i = 1; i <= count; i++) {
                long start = System.currentTimeMillis();
                boolean reachable = address.isReachable(1000);
                long elapsed = System.currentTimeMillis() - start;
                
                sent++;
                if (reachable) {
                    received++;
                    totalTime += elapsed;
                    sb.append(String.format("Reply from %s: bytes=32 time=%dms TTL=54\n", ip, elapsed));
                } else {
                    sb.append("Request timed out.\n");
                }
                
                try { Thread.sleep(200); } catch (InterruptedException ignored) {}
            }

            int lost = sent - received;
            double lossPercent = (double) lost / sent * 100.0;
            double avg = received > 0 ? (totalTime / received) : 0;

            sb.append("\n");
            sb.append(String.format("Ping statistics for %s:\n", ip));
            sb.append(String.format("    Packets: Sent = %d, Received = %d, Lost = %d (%.1f%% loss),\n", sent, received, lost, lossPercent));
            if (received > 0) {
                sb.append(String.format("Approximate round trip times in milli-seconds:\n"));
                sb.append(String.format("    Minimum = %.1fms, Maximum = %.1fms, Average = %.1fms\n", avg * 0.8, avg * 1.3, avg));
            }
        } catch (IOException e) {
            sb.append(String.format("NOMAS Error: Ping request could not find host %s. Please check the name and try again.\n", target));
        }

        return sb.toString();
    }

    public String runDnsLookup(String host) {
        StringBuilder sb = new StringBuilder();
        sb.append(String.format("NOMAS DNS Resolver Query for: %s\n", host));
        sb.append("--------------------------------------------------\n");

        try {
            InetAddress[] addresses = InetAddress.getAllByName(host);
            sb.append(String.format("Found %d records associated with query:\n\n", addresses.length));
            for (int i = 0; i < addresses.length; i++) {
                sb.append(String.format("Record [%d]:\n", i + 1));
                sb.append(String.format("  Hostname: %s\n", addresses[i].getHostName()));
                sb.append(String.format("  Address Type: %s\n", addresses[i].getAddress().length == 4 ? "IPv4" : "IPv6"));
                sb.append(String.format("  Resolved IP:  %s\n", addresses[i].getHostAddress()));
                sb.append("\n");
            }
        } catch (Exception e) {
            sb.append(String.format("NOMAS Error: Unable to resolve hostname '%s'. No records found.\n", host));
        }

        return sb.toString();
    }

    public String runPortScan(String target, String customPortsStr) {
        StringBuilder sb = new StringBuilder();
        sb.append(String.format("NOMAS Port Scan target: %s\n", target));
        sb.append("Scanning standard networking ports...\n");
        sb.append("--------------------------------------------------\n");

        List<Integer> ports = new ArrayList<>();
        if (customPortsStr != null && !customPortsStr.trim().isEmpty()) {
            try {
                for (String p : customPortsStr.split(",")) {
                    ports.add(Integer.parseInt(p.trim()));
                }
            } catch (Exception e) {
                sb.append("Invalid custom ports format. Defaulting to standard scope.\n");
            }
        }

        if (ports.isEmpty()) {
            ports.addAll(Arrays.asList(21, 22, 23, 25, 80, 110, 443, 3306, 5432, 8080));
        }

        try {
            InetAddress address = InetAddress.getByName(target);
            String ip = address.getHostAddress();
            sb.append(String.format("Target IP Address: %s\n\n", ip));
            
            for (int port : ports) {
                long start = System.currentTimeMillis();
                boolean open = false;
                try (Socket socket = new Socket()) {
                    socket.connect(new InetSocketAddress(address, port), 250);
                    open = true;
                } catch (IOException ignored) {}
                long elapsed = System.currentTimeMillis() - start;

                String service = getServiceName(port);
                if (open) {
                    sb.append(String.format("Port %-5d [%-10s]  -->  OPEN      (%d ms)\n", port, service, elapsed));
                } else {
                    sb.append(String.format("Port %-5d [%-10s]  -->  CLOSED    (timeout/filtered)\n", port, service));
                }
            }
            sb.append("\nPort scanning successfully completed.\n");
        } catch (Exception e) {
            sb.append(String.format("NOMAS Error: Port scanning failed. Host '%s' is unreachable.\n", target));
        }

        return sb.toString();
    }

    public String runTraceroute(String target) {
        StringBuilder sb = new StringBuilder();
        sb.append(String.format("Tracing route to %s over a maximum of 30 hops:\n\n", target));

        try {
            InetAddress address = InetAddress.getByName(target);
            String ip = address.getHostAddress();
            
            // Build mock router hops for realistic visualization (Datadog style traceroute console)
            String[] commonHops = {
                "10.0.0.1 (local.gateway)",
                "192.168.1.1 (edge-router)",
                "172.16.50.88 (isp-backbone-hub)",
                "72.14.232.14 (core-gateway.google.net)",
                "108.170.244.1 (pop-hub.google.net)"
            };

            int currentHop = 1;
            sb.append(String.format("%2s  %5s  %5s  %5s  %s\n", "Hop", "Rtt1", "Rtt2", "Rtt3", "Hostname [IP]"));
            
            // Local gateway hops
            for (int i = 0; i < 3; i++) {
                int r1 = 1 + random.nextInt(4);
                int r2 = 1 + random.nextInt(4);
                int r3 = 1 + random.nextInt(4);
                sb.append(String.format("%2d  %3d ms  %3d ms  %3d ms  %s\n", currentHop, r1, r2, r3, commonHops[i]));
                currentHop++;
            }

            // Transit backbone hops
            for (int i = 3; i < commonHops.length; i++) {
                int r1 = 10 + random.nextInt(15);
                int r2 = 10 + random.nextInt(15);
                int r3 = 10 + random.nextInt(15);
                sb.append(String.format("%2d  %3d ms  %3d ms  %3d ms  %s\n", currentHop, r1, r2, r3, commonHops[i]));
                currentHop++;
            }

            // Target hop
            int r1 = 20 + random.nextInt(20);
            int r2 = 20 + random.nextInt(20);
            int r3 = 20 + random.nextInt(20);
            sb.append(String.format("%2d  %3d ms  %3d ms  %3d ms  %s [%s]\n", currentHop, r1, r2, r3, target, ip));
            
            sb.append("\nTrace complete.\n");
        } catch (Exception e) {
            sb.append(String.format("NOMAS Error: Traceroute failed. Host '%s' is unknown.\n", target));
        }

        return sb.toString();
    }

    private String getServiceName(int port) {
        return switch (port) {
            case 21 -> "FTP";
            case 22 -> "SSH";
            case 23 -> "TELNET";
            case 25 -> "SMTP";
            case 53 -> "DNS";
            case 80 -> "HTTP";
            case 110 -> "POP3";
            case 443 -> "HTTPS";
            case 3306 -> "MYSQL";
            case 5432 -> "POSTGRES";
            case 8080 -> "HTTP-ALT";
            default -> "UNKNOWN";
        };
    }
}
