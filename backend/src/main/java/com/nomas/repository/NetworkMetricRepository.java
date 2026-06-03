package com.nomas.repository;

import com.nomas.model.NetworkMetric;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface NetworkMetricRepository extends JpaRepository<NetworkMetric, Long> {
    List<NetworkMetric> findByHostIdAndTimestampAfterOrderByTimestampAsc(Long hostId, LocalDateTime timestamp);
    List<NetworkMetric> findTop100ByHostIdOrderByTimestampDesc(Long hostId);
}
