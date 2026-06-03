package com.nomas.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "automation_logs")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AutomationLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "host_id", nullable = false)
    private Host host;

    @Column(name = "action_taken", nullable = false)
    private String actionTaken; // Restart Service, Clear Cache, etc.

    @Column(nullable = false)
    private String status; // TRIGGERED, SUCCESS, FAILED

    @Column(columnDefinition = "TEXT")
    private String output;

    @Column(nullable = false)
    private LocalDateTime timestamp;
}
