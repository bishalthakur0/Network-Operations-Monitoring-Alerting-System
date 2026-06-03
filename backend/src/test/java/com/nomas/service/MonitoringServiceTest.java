package com.nomas.service;

import com.nomas.model.Host;
import com.nomas.repository.HostRepository;
import com.nomas.repository.NetworkMetricRepository;
import com.nomas.repository.ServiceCheckRepository;
import com.nomas.websocket.NomasWebSocketHandler;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Arrays;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class MonitoringServiceTest {

    @Mock
    private HostRepository hostRepository;
    @Mock
    private NetworkMetricRepository metricRepository;
    @Mock
    private ServiceCheckRepository serviceCheckRepository;
    @Mock
    private AlertService alertService;
    @Mock
    private NomasWebSocketHandler webSocketHandler;

    @InjectMocks
    private MonitoringService monitoringService;

    @Test
    public void testExecuteMonitoringCycle() {
        Host host1 = Host.builder()
                .id(1L)
                .name("Google DNS")
                .ipAddress("192.0.2.1") // mock IP pattern to bypass real ping
                .environment("PRODUCTION")
                .status("ONLINE")
                .monitorPing(true)
                .monitorHttp(false)
                .monitorDatabase(false)
                .monitorSsh(false)
                .build();

        Host host2 = Host.builder()
                .id(2L)
                .name("Staging Web App")
                .ipAddress("192.0.2.2")
                .environment("STAGING")
                .status("ONLINE")
                .monitorPing(true)
                .monitorHttp(true)
                .httpPath("http://example.com/health")
                .monitorDatabase(false)
                .monitorSsh(false)
                .build();

        List<Host> hostList = Arrays.asList(host1, host2);
        when(hostRepository.findAll()).thenReturn(hostList);

        // Run cycle
        monitoringService.executeMonitoringCycle();

        // Verify database writes
        verify(metricRepository, atLeastOnce()).save(any());
        verify(serviceCheckRepository, atLeastOnce()).save(any());
        
        // Verify host repository update is stored
        verify(hostRepository, atLeastOnce()).save(any(Host.class));
    }
}
