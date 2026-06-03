package com.nomas.repository;

import com.nomas.model.Incident;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface IncidentRepository extends JpaRepository<Incident, Long> {
    List<Incident> findByStatusNotOrderByCreatedAtDesc(String status);
    List<Incident> findByHostIdOrderByCreatedAtDesc(Long hostId);
    List<Incident> findTop50ByOrderByCreatedAtDesc();
}
