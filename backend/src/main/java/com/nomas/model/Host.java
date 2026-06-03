package com.nomas.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "hosts")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Host {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String ipAddress;

    @Column(nullable = false)
    private String environment; // PRODUCTION, STAGING, DEVELOPMENT

    @Column(nullable = false)
    private String status; // ONLINE, OFFLINE

    @Column(nullable = false)
    @Builder.Default
    private Integer checkIntervalSeconds = 15;

    @Column(nullable = false)
    @Builder.Default
    private Boolean monitorPing = true;

    @Column(nullable = false)
    @Builder.Default
    private Boolean monitorHttp = false;

    private String httpPath; // e.g. "http://ip:port/health" or path

    @Column(nullable = false)
    @Builder.Default
    private Boolean monitorSsh = false;

    @Column(nullable = false)
    @Builder.Default
    private Boolean monitorDatabase = false;

    @Builder.Default
    private Integer databasePort = 5432;

    @Column(nullable = false)
    @Builder.Default
    private Long uptimeMinutes = 0L;

    @Column(nullable = false)
    @Builder.Default
    private Long downtimeMinutes = 0L;
    
    public double getAvailabilityPercentage() {
        long total = uptimeMinutes + downtimeMinutes;
        if (total == 0) return 100.0;
        return (double) uptimeMinutes * 100.0 / total;
    }
}
