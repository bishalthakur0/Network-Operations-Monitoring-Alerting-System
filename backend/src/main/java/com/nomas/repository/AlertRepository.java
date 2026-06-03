package com.nomas.repository;

import com.nomas.model.Alert;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AlertRepository extends JpaRepository<Alert, Long> {
    List<Alert> findByIsResolvedFalseOrderByTimestampDesc();
    List<Alert> findByHostIdOrderByTimestampDesc(Long hostId);
    List<Alert> findTop50ByOrderByTimestampDesc();
}
