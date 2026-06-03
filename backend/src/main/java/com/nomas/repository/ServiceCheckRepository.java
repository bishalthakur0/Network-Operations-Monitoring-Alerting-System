package com.nomas.repository;

import com.nomas.model.ServiceCheck;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ServiceCheckRepository extends JpaRepository<ServiceCheck, Long> {
    List<ServiceCheck> findByHostIdOrderByTimestampDesc(Long hostId);
    Optional<ServiceCheck> findTopByHostIdAndServiceNameOrderByTimestampDesc(Long hostId, String serviceName);
}
