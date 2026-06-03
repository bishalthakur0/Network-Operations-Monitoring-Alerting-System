package com.nomas.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "incidents")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Incident {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "host_id", nullable = false)
    private Host host;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "alert_id")
    private Alert alert;

    @Column(nullable = false)
    private String status; // OPEN, INVESTIGATING, RESOLVED, CLOSED

    private String rootCause;

    @Column(length = 1000)
    private String resolutionNotes;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;
}
