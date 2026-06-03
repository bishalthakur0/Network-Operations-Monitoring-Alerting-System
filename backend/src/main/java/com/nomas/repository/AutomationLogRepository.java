package com.nomas.repository;

import com.nomas.model.AutomationLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AutomationLogRepository extends JpaRepository<AutomationLog, Long> {
    List<AutomationLog> findByHostIdOrderByTimestampDesc(Long hostId);
    List<AutomationLog> findTop50ByOrderByTimestampDesc();
}
