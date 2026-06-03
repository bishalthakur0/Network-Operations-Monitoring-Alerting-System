package com.nomas.controller;

import com.nomas.model.NetworkMetric;
import com.nomas.model.ServiceCheck;
import com.nomas.repository.NetworkMetricRepository;
import com.nomas.repository.ServiceCheckRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/metrics")
@RequiredArgsConstructor
public class MetricsController {

    private final NetworkMetricRepository metricRepository;
    private final ServiceCheckRepository serviceCheckRepository;

    @GetMapping("/hosts/{hostId}")
    public ResponseEntity<List<NetworkMetric>> getHostMetrics(
            @PathVariable Long hostId,
            @RequestParam(defaultValue = "24") int hours) {
        
        LocalDateTime threshold = LocalDateTime.now().minusHours(hours);
        List<NetworkMetric> metrics = metricRepository.findByHostIdAndTimestampAfterOrderByTimestampAsc(hostId, threshold);
        
        // Fallback in case we need a quick look
        if (metrics.isEmpty()) {
            metrics = metricRepository.findTop100ByHostIdOrderByTimestampDesc(hostId);
        }
        
        return ResponseEntity.ok(metrics);
    }

    @GetMapping("/hosts/{hostId}/services")
    public ResponseEntity<List<ServiceCheck>> getHostServiceChecks(@PathVariable Long hostId) {
        List<ServiceCheck> checks = serviceCheckRepository.findByHostIdOrderByTimestampDesc(hostId);
        // limit to latest few if needed, but since it's history, simple list is fine
        return ResponseEntity.ok(checks);
    }
}
