package com.nomas.controller;

import com.nomas.service.DiagnosticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/diagnostics")
@RequiredArgsConstructor
public class DiagnosticsController {

    private final DiagnosticsService diagnosticsService;

    @GetMapping("/ping")
    public ResponseEntity<String> ping(
            @RequestParam String target,
            @RequestParam(defaultValue = "4") int count) {
        return ResponseEntity.ok(diagnosticsService.runPing(target, count));
    }

    @GetMapping("/dns")
    public ResponseEntity<String> dnsLookup(@RequestParam String host) {
        return ResponseEntity.ok(diagnosticsService.runDnsLookup(host));
    }

    @GetMapping("/portscan")
    public ResponseEntity<String> portScan(
            @RequestParam String target,
            @RequestParam(required = false) String ports) {
        return ResponseEntity.ok(diagnosticsService.runPortScan(target, ports));
    }

    @GetMapping("/traceroute")
    public ResponseEntity<String> traceroute(@RequestParam String target) {
        return ResponseEntity.ok(diagnosticsService.runTraceroute(target));
    }
}
