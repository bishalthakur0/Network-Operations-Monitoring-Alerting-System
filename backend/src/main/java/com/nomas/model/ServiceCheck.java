package com.nomas.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "service_checks")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceCheck {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "host_id", nullable = false)
    private Host host;

    @Column(nullable = false)
    private String serviceName; // HTTP, SSH, DATABASE, TCP

    @Column(nullable = false)
    private Boolean isUp;

    @Column(nullable = false)
    private Double responseTimeMs;

    @Column(nullable = false)
    private LocalDateTime timestamp;
}
