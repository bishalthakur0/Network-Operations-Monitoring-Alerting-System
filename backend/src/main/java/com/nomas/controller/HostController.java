package com.nomas.controller;

import com.nomas.model.Host;
import com.nomas.repository.HostRepository;
import com.nomas.service.MonitoringService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/hosts")
@RequiredArgsConstructor
public class HostController {

    private final HostRepository hostRepository;
    private final MonitoringService monitoringService;

    @GetMapping
    public ResponseEntity<List<Host>> getAllHosts() {
        return ResponseEntity.ok(hostRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Host> getHostById(@PathVariable Long id) {
        return hostRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Host> createHost(@RequestBody Host host) {
        // Default values
        if (host.getStatus() == null) host.setStatus("ONLINE");
        if (host.getUptimeMinutes() == null) host.setUptimeMinutes(0L);
        if (host.getDowntimeMinutes() == null) host.setDowntimeMinutes(0L);
        
        Host saved = hostRepository.save(host);
        
        // Asynchronously run a quick check (or inline for simplicity)
        try {
            // Run a quick cycle to initialize metrics for this host
            new Thread(() -> {
                try {
                    // Let the service monitor it in the background
                    monitoringService.executeMonitoringCycle();
                } catch(Exception ignored) {}
            }).start();
        } catch (Exception ignored) {}

        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Host> updateHost(@PathVariable Long id, @RequestBody Host updatedHost) {
        return hostRepository.findById(id)
                .map(host -> {
                    host.setName(updatedHost.getName());
                    host.setIpAddress(updatedHost.getIpAddress());
                    host.setEnvironment(updatedHost.getEnvironment());
                    host.setMonitorPing(updatedHost.getMonitorPing());
                    host.setMonitorHttp(updatedHost.getMonitorHttp());
                    host.setHttpPath(updatedHost.getHttpPath());
                    host.setMonitorSsh(updatedHost.getMonitorSsh());
                    host.setMonitorDatabase(updatedHost.getMonitorDatabase());
                    host.setDatabasePort(updatedHost.getDatabasePort());
                    host.setCheckIntervalSeconds(updatedHost.getCheckIntervalSeconds());
                    return ResponseEntity.ok(hostRepository.save(host));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteHost(@PathVariable Long id) {
        if (hostRepository.existsById(id)) {
            hostRepository.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/{id}/check")
    public ResponseEntity<Void> forceCheck(@PathVariable Long id) {
        // Runs a quick cycle of monitoring
        new Thread(monitoringService::executeMonitoringCycle).start();
        return ResponseEntity.ok().build();
    }
}
